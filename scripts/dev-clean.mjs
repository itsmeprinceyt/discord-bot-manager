#!/usr/bin/env node
/**
 * npm run dev:clean
 *
 * One command to get a fresh Next.js dev server:
 *
 *   1. Stops every dev server still running for this project
 *      (Node processes on the dev port, and Next.js processes whose
 *      command line points at this project folder).
 *   2. Deletes the `.next` build cache.
 *   3. Starts `npm run dev` in the same terminal.
 *
 * Portable across Windows (PowerShell + netstat), macOS and Linux (lsof /
 * ss / ps). Respects the PORT env var (defaults to 3000), NO_COLOR and
 * FORCE_COLOR, so it plays nicely in CI logs and dumb terminals too.
 *
 * Usage:
 *   npm run dev:clean
 *   PORT=4000 npm run dev:clean
 */
import { execFileSync, execSync, spawn } from "node:child_process";
import {
  existsSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const projectName = path.basename(projectRoot);
const port = Number(process.env.PORT) || 3000;
const isWindows = process.platform === "win32";

/* ------------------------------------------------------------------ */
/* Terminal styling                                                    */
/* ------------------------------------------------------------------ */

const useColor =
  "FORCE_COLOR" in process.env && process.env.FORCE_COLOR !== "0"
    ? true
    : !("NO_COLOR" in process.env) && Boolean(process.stdout.isTTY);

const paint = (code, text) =>
  useColor ? `\x1b[${code}m${text}\x1b[0m` : text;

const bold = (text) => paint("1", text);
const dim = (text) => paint("2", text);
const red = (text) => paint("31", text);
const green = (text) => paint("32", text);
const yellow = (text) => paint("33", text);
const cyan = (text) => paint("36", text);

const ok = (text) => `${green("✓")} ${text}`;
const fail = (text) => `${red("✗")} ${red(text)}`;
const warn = (text) => `${yellow("!")} ${yellow(text)}`;
const step = (text) => `${cyan("▸")} ${bold(text)}`;
const detail = (text) => `    ${dim(text)}`;

const LINE = dim("─".repeat(56));

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function execQuiet(command) {
  try {
    return execSync(command, {
      stdio: ["ignore", "pipe", "ignore"],
      windowsHide: true,
    }).toString();
  } catch (error) {
    return error?.stdout?.toString?.() ?? "";
  }
}

function runPowerShell(script) {
  try {
    return execFileSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-NonInteractive",
        "-EncodedCommand",
        Buffer.from(script, "utf16le").toString("base64"),
      ],
      { stdio: ["ignore", "pipe", "ignore"], windowsHide: true },
    ).toString();
  } catch (error) {
    return error?.stdout?.toString?.() ?? "";
  }
}

function directorySize(dir) {
  let total = 0;
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) total += directorySize(fullPath);
      else if (entry.isFile()) total += statSync(fullPath).size;
    }
  } catch {
    // A file may vanish while measuring; the total is only for display.
  }
  return total;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  const display = exponent === 0 || value >= 100 ? value.toFixed(0) : value.toFixed(1);
  return `${display} ${units[exponent]}`;
}

/** Friendly name for a process row in the "stopped" log. */
function describeProcess(proc) {
  const cmd = proc.commandLine || "";
  if (cmd.includes("next") && cmd.includes("dev")) return "Next.js dev server";
  if (cmd.includes("next")) return "Next.js process";
  return proc.name || "node process";
}

/* ------------------------------------------------------------------ */
/* Process discovery                                                   */
/* ------------------------------------------------------------------ */

/** True when one of the process's ancestors is also being killed (its
 *  tree kill already covers this process, so it needs no separate kill). */
function isCoveredByTarget(proc, targets, procsByPid) {
  const seen = new Set();
  let pid = proc.ppid;
  while (pid && !seen.has(pid)) {
    seen.add(pid);
    if (targets.has(pid)) return true;
    pid = procsByPid.get(pid)?.ppid;
  }
  return false;
}

/** Walk parent links so we never kill the shell/Node chain running us. */
function ancestorPids(procsByPid, startPid) {
  const seen = new Set();
  let pid = startPid;
  while (pid && !seen.has(pid)) {
    seen.add(pid);
    pid = procsByPid.get(pid)?.ppid;
  }
  return seen;
}

/** PIDs listening on the dev port, from `netstat -ano`. */
function windowsPortPids() {
  const pids = new Set();
  const output = execQuiet("netstat -ano");
  for (const line of output.split(/\r?\n/)) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 5) continue;
    if (parts[0] !== "TCP" || parts[3] !== "LISTENING") continue;
    if (!parts[1].endsWith(`:${port}`)) continue;
    if (/^\d+$/.test(parts[4])) pids.add(Number(parts[4]));
  }
  return pids;
}

function findWindowsTargets() {
  const result = { targets: [], warnings: [] };
  const json = runPowerShell(
    "Get-CimInstance Win32_Process | " +
      "Select-Object ProcessId, ParentProcessId, Name, CommandLine | " +
      "ConvertTo-Json -Compress",
  );
  if (!json.trim()) return result;

  let raw;
  try {
    raw = JSON.parse(json);
  } catch {
    return result;
  }
  const list = Array.isArray(raw) ? raw : [raw];

  const procsByPid = new Map();
  for (const p of list) {
    procsByPid.set(Number(p.ProcessId), {
      pid: Number(p.ProcessId),
      ppid: Number(p.ParentProcessId),
      name: String(p.Name ?? "").toLowerCase(),
      commandLine: String(p.CommandLine ?? "").toLowerCase(),
    });
  }

  const skip = ancestorPids(procsByPid, process.pid);
  const rootLower = projectRoot.toLowerCase();
  const portPids = windowsPortPids();
  const targets = new Map();

  for (const proc of procsByPid.values()) {
    if (proc.name !== "node.exe" || skip.has(proc.pid)) continue;

    const isPortOwner = portPids.has(proc.pid);
    const isProjectNext =
      proc.commandLine.includes(rootLower) &&
      proc.commandLine.includes("next");

    if (isPortOwner || isProjectNext) {
      targets.set(proc.pid, proc);
    }
  }

  // Report non-Node processes holding the port instead of killing them.
  for (const pid of portPids) {
    if (skip.has(pid)) continue;
    const proc = procsByPid.get(pid);
    if (proc && proc.name !== "node.exe") {
      result.warnings.push(
        `Port ${port} is held by ${proc.name || "unknown"} (PID ${pid}) — not a Node dev server, leaving it alone.`,
      );
    }
  }

  result.targets = [...targets.values()].filter(
    (proc) => !isCoveredByTarget(proc, targets, procsByPid),
  );
  return result;
}

function findPosixTargets() {
  const result = { targets: [], warnings: [] };
  const output = execQuiet("ps -eo pid=,ppid=,command=");
  const procsByPid = new Map();
  for (const line of output.split(/\r?\n/)) {
    const match = line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/);
    if (!match) continue;
    procsByPid.set(Number(match[1]), {
      pid: Number(match[1]),
      ppid: Number(match[2]),
      name: "",
      commandLine: match[3].toLowerCase(),
    });
  }

  const skip = ancestorPids(procsByPid, process.pid);
  const rootLower = projectRoot.toLowerCase();

  const portPids = new Set();
  for (const line of execQuiet(`lsof -ti tcp:${port} -sTCP:LISTEN`).split(/\r?\n/)) {
    const pid = Number(line.trim());
    if (Number.isInteger(pid) && pid > 0) portPids.add(pid);
  }
  if (portPids.size === 0) {
    const ss = execQuiet("ss -ltnp 2>/dev/null");
    for (const line of ss.split(/\r?\n/)) {
      if (!line.includes(`:${port} `) && !line.includes(`:${port}\t`)) continue;
      for (const m of line.matchAll(/pid=(\d+)/g)) portPids.add(Number(m[1]));
    }
  }

  const targets = new Map();
  for (const proc of procsByPid.values()) {
    if (skip.has(proc.pid)) continue;

    const isNode = /\bnode(js)?\b|next/.test(proc.commandLine);
    const isPortOwner = portPids.has(proc.pid);
    const isProjectNext =
      proc.commandLine.includes(rootLower) &&
      proc.commandLine.includes("next");

    if (isProjectNext || (isPortOwner && isNode)) {
      targets.set(proc.pid, proc);
    } else if (isPortOwner) {
      result.warnings.push(
        `Port ${port} is held by PID ${proc.pid} (${proc.commandLine.slice(0, 60) || "unknown"}) — not a Node dev server, leaving it alone.`,
      );
    }
  }

  result.targets = [...targets.values()].filter(
    (proc) => !isCoveredByTarget(proc, targets, procsByPid),
  );
  return result;
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

function isAliveWindows(pid) {
  const out = execQuiet(`tasklist /FI "PID eq ${pid}" /NH`);
  return out.includes(String(pid));
}

function stopTargets(targets) {
  for (const proc of targets) {
    try {
      if (isWindows) {
        execFileSync("taskkill", ["/F", "/T", "/PID", String(proc.pid)], {
          stdio: "ignore",
          windowsHide: true,
        });
      } else {
        process.kill(proc.pid, "SIGKILL");
      }
      console.log(
        `    ${ok(`Stopped ${describeProcess(proc)} ${dim(`(PID ${proc.pid})`)}`)}`,
      );
    } catch (error) {
      // The process may have already exited on its own or with its parent tree.
      if (isWindows && !isAliveWindows(proc.pid)) continue;
      console.log(
        `    ${fail(`Could not stop PID ${proc.pid}: ${error?.message ?? error}`)}`,
      );
    }
  }
}

function removeNextCache() {
  const nextDir = path.join(projectRoot, ".next");
  if (!existsSync(nextDir)) {
    console.log(detail(".next not found, nothing to clear"));
    return;
  }

  const size = directorySize(nextDir);
  try {
    rmSync(nextDir, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 200,
    });
    console.log(`    ${ok(`Removed .next ${dim(`(${formatBytes(size)})`)}`)}`);
  } catch (error) {
    throw new Error(
      `Could not delete .next (${error?.message ?? error}). ` +
        "Close any editor or terminal holding files inside it and try again.",
    );
  }
}

function printHeader() {
  console.log("");
  console.log(`  ${bold(cyan("dev:clean"))} ${dim("·")} ${bold(projectName)}`);
  console.log(`  ${LINE}`);
  console.log(`  ${dim("folder")}  ${projectRoot}`);
  console.log(`  ${dim("port")}    ${port}`);
}

function startDevServer() {
  // On Windows npm is a .cmd shim, so pass the whole command to the shell
  // (with no args array, avoiding Node's DEP0190 deprecation warning).
  const child = isWindows
    ? spawn("npm run dev", { cwd: projectRoot, stdio: "inherit", shell: true })
    : spawn("npm", ["run", "dev"], { cwd: projectRoot, stdio: "inherit" });

  child.on("error", (error) => {
    console.error("");
    console.error(`  ${fail(`Failed to start npm run dev: ${error.message}`)}`);
    process.exit(1);
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      try {
        process.kill(process.pid, signal);
      } catch {
        process.exit(1);
      }
    }
    process.exit(code ?? 0);
  });
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

async function main() {
  printHeader();
  console.log("");

  console.log(`  ${step("Checking for running dev servers")}`);
  const { targets, warnings } = isWindows
    ? findWindowsTargets()
    : findPosixTargets();

  for (const message of warnings) {
    console.log(`    ${warn(message)}`);
  }
  if (targets.length === 0) {
    console.log(detail(`No dev server running on port ${port}`));
  } else {
    stopTargets(targets);
    // Give the OS a moment to release file handles before removing .next.
    await sleep(400);
  }
  console.log("");

  console.log(`  ${step("Clearing .next cache")}`);
  removeNextCache();
  console.log("");

  console.log(`  ${step("Starting npm run dev")}`);
  console.log(`  ${LINE}`);
  console.log("");
  startDevServer();
}

main().catch((error) => {
  console.error("");
  console.error(`  ${fail(error?.message ?? String(error))}`);
  process.exit(1);
});
