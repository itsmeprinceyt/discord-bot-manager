"use client";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useState } from "react";
import {
  LayoutDashboard,
  Settings,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  BarChart3,
  TriangleDashed,
  CircleDashed,
  Database,
  NotebookPen,
  Lightbulb,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { m, useReducedMotion } from "motion/react";
import { useSidebarStateCustom } from "../../../hooks/useSideBarStateCustom";
import { GLASS_ACTIVE, GLASS_SIDEBAR } from "../UI/Glass.util";

const userNavItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  {
    title: "Analytics & Reports",
    href: "/dashboard/analytics-logs",
    icon: <BarChart3 className="h-5 w-5" />,
  },
  {
    title: "Crosstrade Logs",
    href: "/dashboard/crosstrade-logs",
    icon: <TriangleDashed className="h-5 w-5" />,
  },
  {
    title: "Currency Crosstrade Logs",
    href: "/dashboard/currency-crosstrade-logs",
    icon: <CircleDashed className="h-5 w-5" />,
  },
  {
    title: "Manage Accounts",
    href: "/dashboard/accounts",
    icon: <Database className="h-5 w-5" />,
  },
  {
    title: "My Notes",
    href: "/dashboard/todo",
    icon: <NotebookPen className="h-5 w-5" />,
  },
  {
    title: "Suggestions",
    href: "/dashboard/suggestions",
    icon: <Lightbulb className="h-5 w-5" />,
  },
  {
    title: "Settings",
    href: "/dashboard/settings",
    icon: <Settings className="h-5 w-5" />,
  },
  {
    title: "Help & Support",
    href: "/dashboard/help",
    icon: <HelpCircle className="h-5 w-5" />,
  },
];

export default function UserSidebar() {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const [tooltip, setTooltip] = useState<{
    label: string;
    top: number;
    left: number;
  } | null>(null);
  const {
    isCollapsed,
    setIsCollapsed,
    isMobileOpen,
    setIsMobileOpen,
    isMobile,
    isInitialized,
  } = useSidebarStateCustom();

  if (!isInitialized) return null;
  const isRailCollapsed = isCollapsed && !isMobile;
  const showTooltip = (
    event:
      | React.MouseEvent<HTMLAnchorElement>
      | React.FocusEvent<HTMLAnchorElement>,
    label: string,
  ) => {
    if (!isRailCollapsed) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  return (
    <>
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className={`lg:hidden fixed bottom-4 left-4 z-50 p-2 border border-stone-800 rounded text-white cursor-pointer ${GLASS_SIDEBAR}`}
        aria-label={isMobileOpen ? "Close sidebar" : "Open sidebar"}
      >
        {isMobileOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <Menu className="h-5 w-5" />
        )}
      </button>
      <div
        onClick={() => setIsMobileOpen(false)}
        aria-hidden="true"
        className={`lg:hidden fixed top-16 left-64 right-0 bottom-0 z-30 mobile-sidebar-backdrop transition-opacity duration-300 ease-out ${isMobileOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <div
        className={`${isRailCollapsed ? "w-20" : "w-64"} h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] overflow-x-hidden overflow-y-auto overscroll-contain border-r p-2 ${GLASS_SIDEBAR} sidebar-scrollbar transition-all duration-300 fixed left-0 top-16 lg:sticky lg:top-0 lg:h-screen lg:max-h-screen z-40 ${isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <nav className="space-y-2">
          <button
            onClick={setIsCollapsed}
            className={`hidden lg:flex ${isRailCollapsed ? "aspect-square w-full justify-center p-0" : "w-full space-x-3 px-4"} items-center py-3 rounded-md transition-colors text-stone-400 hover:text-white hover:bg-stone-800/30 cursor-pointer`}
            aria-label={isRailCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isRailCollapsed ? (
              <ChevronRight className="h-5 w-5" />
            ) : (
              <ChevronLeft className="h-5 w-5" />
            )}
            {!isRailCollapsed && (
              <span className="text-sm font-medium">Unexpand</span>
            )}
          </button>
          {userNavItems.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard/"
                : pathname === item.href ||
                  pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex w-full items-center ${isRailCollapsed ? "aspect-square justify-center p-0" : "gap-3 px-4"} py-3 rounded-md transition-colors group ${isActive ? "text-blue-400" : "text-stone-400 hover:text-white hover:bg-stone-800/30"}`}
                onClick={() => setIsMobileOpen(false)}
                onMouseEnter={(event) => showTooltip(event, item.title)}
                onMouseLeave={() => setTooltip(null)}
                onFocus={(event) => showTooltip(event, item.title)}
                onBlur={() => setTooltip(null)}
              >
                {isActive && (
                  <m.span
                    layoutId="sidebar-active-tile"
                    className={`pointer-events-none absolute inset-0 rounded-md border ${GLASS_ACTIVE}`}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : {
                            type: "spring",
                            stiffness: 520,
                            damping: 42,
                            mass: 0.7,
                          }
                    }
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 flex shrink-0 items-center justify-center">
                  {item.icon}
                </span>
                {!isRailCollapsed && (
                  <span className="relative z-10 min-w-0 flex-1 text-sm font-medium">
                    {item.title}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
      {tooltip &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="glass-menu fixed z-100 -translate-y-1/2 whitespace-nowrap rounded-lg border px-3 py-2 text-sm text-white shadow-xl pointer-events-none"
            style={{ top: tooltip.top, left: tooltip.left }}
          >
            <span className="sidebar-tooltip-notch" aria-hidden="true" />
            {tooltip.label}
          </div>,
          document.body,
        )}
    </>
  );
}
