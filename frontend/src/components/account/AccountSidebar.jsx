import {
  NavLink,
} from "react-router-dom";

import {
  LayoutDashboard,
  Package,
  Palette,
  FileText,
  Receipt,
  MapPin,
  UserRound,
  ShoppingBag,
} from "lucide-react";

const navigation = [
  {
    label: "Overview",
    path: "/account",
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: "My orders",
    path: "/account/orders",
    icon: Package,
  },
  {
    label: "Saved designs",
    path: "/account/designs",
    icon: Palette,
  },
  {
    label: "Quotations",
    path: "/account/quotes",
    icon: FileText,
  },
  {
    label: "Invoices",
    path: "/account/invoices",
    icon: Receipt,
  },
  {
    label: "Saved addresses",
    path: "/account/addresses",
    icon: MapPin,
  },
  {
    label: "My profile",
    path: "/account/profile",
    icon: UserRound,
  },
];

export default function AccountSidebar() {
  return (
    <aside className="rounded-xl border
      border-line bg-white p-3">

      <div className="mb-3 border-b
        border-line px-3 pb-4 pt-2">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11
            items-center justify-center
            rounded-full bg-primary-light">

            <UserRound
              size={22}
              className="text-primary"
            />
          </div>

          <div>
            <p className="font-semibold text-primary">
              My account
            </p>

            <p className="text-xs text-muted">
              Customer workspace
            </p>
          </div>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto
        lg:flex-col lg:overflow-visible">

        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3
                rounded-lg px-3 py-3 text-sm
                transition-colors ${
                  isActive
                    ? "bg-primary-light font-semibold text-primary"
                    : "text-muted hover:bg-background hover:text-primary"
                }`
              }
            >
              <Icon size={18} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-4 hidden border-t
        border-line pt-3 lg:block">

        <NavLink
          to="/products"
          className="flex items-center gap-3
            rounded-lg px-3 py-3 text-sm
            font-medium text-accent
            hover:bg-accent-light"
        >
          <ShoppingBag size={18} />
          Continue shopping
        </NavLink>
      </div>
    </aside>
  );
}