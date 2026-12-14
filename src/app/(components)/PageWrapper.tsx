"use client";
import Sidebar from "./Sidebar/Sidebar.index";

interface PageWrapperProps {
  children: React.ReactNode;
  withSidebar?: boolean;
  sidebarRole?: "admin" | "user";
}

export default function PageWrapper({
  children,
  withSidebar = false,
  sidebarRole,
}: PageWrapperProps) {
  return (
    <div className="h-screen w-full relative flex flex-col overflow-hidden">
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {withSidebar && <Sidebar role={sidebarRole} />}

        <div className="page-content-scrollbar flex-1 min-h-0 overflow-y-auto">{children}</div>
      </div>

      <div className="page-backdrop absolute inset-0 -z-10" />
    </div>
  );
}
