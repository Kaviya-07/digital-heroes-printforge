import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";

import AdminSidebar from "../components/layout/AdminSidebar";
import AuthActions from "../components/auth/AuthActions";

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const location = useLocation();

  const currentSection =
    location.pathname.split("/")[2] || "dashboard";

  const pageTitle = currentSection
    .split("-")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");

  return (
    <div className="min-h-screen bg-background">

      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen lg:ml-[248px]">

        <header className="sticky top-0 z-30 flex
          h-16 items-center justify-between gap-4
          border-b border-line bg-white px-4 sm:px-6">

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open admin navigation"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden"
            >
              <Menu size={23} />
            </button>

            <div>
              <h1 className="font-semibold text-ink">
                {pageTitle}
              </h1>

              <p className="text-xs text-muted">
                Admin Workspace
              </p>
            </div>
          </div>

          <AuthActions showName />
        </header>

        <main className="p-4 sm:p-6">
          <Outlet />
        </main>

      </div>
    </div>
  );
}