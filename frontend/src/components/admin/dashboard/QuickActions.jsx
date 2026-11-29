import { Link } from "react-router-dom";

import {
  ShoppingBag,
  PackagePlus,
  FileCheck,
  Factory,
  Users,
  BarChart3,
  ArrowUpRight,
} from "lucide-react";

const actions = [
  {
    title: "Manage orders",
    description: "View customer orders",
    icon: ShoppingBag,
    path: "/admin/orders",
  },
  {
    title: "Manage products",
    description: "Catalogue and pricing",
    icon: PackagePlus,
    path: "/admin/products",
  },
  {
    title: "Artwork proofs",
    description: "Review and publish proofs",
    icon: FileCheck,
    path: "/admin/proofs",
  },
  {
    title: "Production jobs",
    description: "Manage print production",
    icon: Factory,
    path: "/admin/production",
  },
  {
    title: "Customers",
    description: "Customer information",
    icon: Users,
    path: "/admin/customers",
  },
  {
    title: "Reports",
    description: "Business performance",
    icon: BarChart3,
    path: "/admin/reports",
  },
];

export default function QuickActions() {
  return (
    <section className="rounded-xl border
      border-line bg-white p-5">

      <h2 className="text-lg font-semibold text-primary">
        Quick actions
      </h2>

      <p className="mt-1 text-sm text-muted">
        Access administrative modules
      </p>

      <div className="mt-5 grid grid-cols-1
        gap-3 sm:grid-cols-2 xl:grid-cols-3">

        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.path}
              to={action.path}
              className="group flex items-center
                gap-3 rounded-lg border
                border-line p-4
                transition-colors
                hover:border-accent
                hover:bg-accent-light"
            >
              <div className="flex h-10 w-10
                shrink-0 items-center
                justify-center rounded-lg
                bg-primary-light text-primary">

                <Icon size={20} />
              </div>

              <div className="min-w-0 flex-1">

                <p className="text-sm
                  font-semibold text-primary">

                  {action.title}
                </p>

                <p className="mt-1 text-xs text-muted">
                  {action.description}
                </p>
              </div>

              <ArrowUpRight
                size={16}
                className="shrink-0 text-muted
                  group-hover:text-accent"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}