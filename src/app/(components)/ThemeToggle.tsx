"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { GLASS_PILL } from "./UI/Glass.util";

type Theme = "dark" | "light";

const STORAGE_KEY = "gmp-theme";
const THEME_EVENT = "gmp-theme-change";

function readTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle("light", theme === "light");
  root.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked. The theme still applies for this page.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

interface ThemeToggleProps {
  className?: string;
}

/** Light/dark switch. Every instance stays in sync through a DOM event. */
export default function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const sync = () => setTheme(readTheme());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = () => {
    applyTheme(readTheme() === "light" ? "dark" : "light");
  };

  const isLight = theme === "light";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isLight ? "Switch to dark mode" : "Switch to light mode"}
      aria-pressed={isLight}
      title={isLight ? "Dark mode" : "Light mode"}
      className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-stone-800 text-stone-400 transition-colors hover:text-white ${GLASS_PILL} ${className}`}
    >
      {isLight ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
