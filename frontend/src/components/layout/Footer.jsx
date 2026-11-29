
import { Link } from "react-router-dom";

import {
  Layers,
  ShieldCheck,
  PackageCheck,
  Headphones,
} from "lucide-react";

import {
  divisions,
} from "../../constants/navigation";

export default function Footer() {
  return (
    <footer className="mt-auto">

      {/* Service highlights */}

      <div className="border-y border-line bg-white">

        <div className="page-container grid gap-5 py-6 sm:grid-cols-3">

          {[
            {
              icon: ShieldCheck,
              title: "Secure payments",
              description: "Protected checkout",
            },
            {
              icon: PackageCheck,
              title: "Quality printing",
              description: "Professional production",
            },
            {
              icon: Headphones,
              title: "Customer support",
              description: "Here to help",
            },
          ].map(({ icon: Icon, title, description }) => (

            <div
              key={title}
              className="flex items-center justify-center gap-3"
            >
              <Icon
                size={27}
                className="text-accent"
              />

              <div>
                <p className="font-medium">{title}</p>
                <p className="text-xs text-muted">
                  {description}
                </p>
              </div>
            </div>

          ))}

        </div>

      </div>

      {/* Footer content */}

      <div className="bg-primary text-white">

        <div className="page-container grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">

          <div>
            <Link
              to="/"
              className="flex items-center gap-2"
            >
              <Layers size={30} />

              <span className="text-2xl font-bold">
                PrintForge.
              </span>
            </Link>

            <p className="mt-4 text-sm leading-6 text-white/70">
              Professional custom printing and
              personalised products, designed
              around your requirements.
            </p>
          </div>

          <div>
            <h3 className="mb-4 font-semibold">
              Our Products
            </h3>

            <div className="space-y-2.5">

              {divisions.map(item => (
                <Link
                  key={item.slug}
                  to={`/products?division=${item.slug}`}
                  className="block text-sm text-white/70 hover:text-white"
                >
                  {item.name}
                </Link>
              ))}

            </div>
          </div>

          <div>
            <h3 className="mb-4 font-semibold">
              Customer Account
            </h3>

            {[
              ["My Account", "/account"],
              ["My Orders", "/account/orders"],
              ["Saved Designs", "/account/designs"],
              ["Invoices", "/account/invoices"],
            ].map(([label, path]) => (
              <Link
                key={path}
                to={path}
                className="mb-2.5 block text-sm text-white/70 hover:text-white"
              >
                {label}
              </Link>
            ))}
          </div>

          <div>
            <h3 className="mb-4 font-semibold">
              Information
            </h3>

            {[
              ["About Us", "/about"],
              ["Gallery", "/gallery"],
              ["Contact Us", "/contact"],
              ["Privacy Policy", "/privacy"],
              ["Terms & Conditions", "/terms"],
            ].map(([label, path]) => (
              <Link
                key={path}
                to={path}
                className="mb-2.5 block text-sm text-white/70 hover:text-white"
              >
                {label}
              </Link>
            ))}
          </div>

        </div>

        <div className="border-t border-white/15">

          <div className="page-container py-4 text-center text-xs text-white/60">
            © {new Date().getFullYear()} PrintForge.
            All rights reserved.
          </div>

        </div>

      </div>

    </footer>
  );
}
