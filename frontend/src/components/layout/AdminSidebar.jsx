
import { Link, NavLink } from "react-router-dom";

import {
  Layers,
  ArrowUpRight,
  X,
} from "lucide-react";

import {
  adminNavigation,
} from "../../constants/navigation";

export default function AdminSidebar({
  open = false,
  onClose,
}) {
  return (
    <>

      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-[248px] flex-col
          bg-primary text-white
          transition-transform
          lg:translate-x-0
          ${open ? "translate-x-0" : "-translate-x-full"}
        `}
      >

        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-white/10 px-5">

          <Link
            to="/admin"
            onClick={onClose}
            className="flex items-center gap-2"
          >
            <Layers size={27} />

            <span className="text-xl font-bold">
              PrintForge.
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden"
          >
            <X size={20} />
          </button>

        </div>

        <div className="px-5 pt-4 pb-2 text-xs text-white/50">
          ADMIN WORKSPACE
        </div>

        <nav className="custom-scrollbar flex-1 overflow-y-auto px-3 pb-4">

          {adminNavigation.map(group => (

            <div
              key={group.group}
              className="mt-4"
            >

              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                {group.group}
              </p>

              <div className="space-y-0.5">

                {group.items.map(item => {

                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/admin"}
                      onClick={onClose}
                      className={({ isActive }) => `
                        flex items-center gap-3
                        rounded-lg px-3 py-2.5
                        text-[13px] transition-colors
                        ${
                          isActive
                            ? "bg-white/15 font-medium text-white"
                            : "text-white/70 hover:bg-white/10 hover:text-white"
                        }
                      `}
                    >
                      <Icon size={17} />

                      {item.label}
                    </NavLink>
                  );

                })}

              </div>

            </div>

          ))}

        </nav>

        <div className="border-t border-white/10 p-3">

          <Link
            to="/"
            className="flex items-center justify-between rounded-lg px-3 py-3 text-sm text-white/80 hover:bg-white/10"
          >
            View storefront

            <ArrowUpRight size={16} />
          </Link>

        </div>

      </aside>

    </>
  );
}
