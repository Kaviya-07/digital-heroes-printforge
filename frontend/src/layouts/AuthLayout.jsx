
import { Link, Outlet } from "react-router-dom";

import {
  Layers,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">

      {/* Brand panel */}

      <div className="relative hidden overflow-hidden bg-primary p-12 text-white lg:flex lg:flex-col lg:justify-between">

        <Link
          to="/"
          className="flex items-center gap-3"
        >
          <Layers size={36} />

          <span className="text-3xl font-bold">
            PrintForge.
          </span>
        </Link>

        <div className="max-w-lg">

          <p className="mb-4 text-sm uppercase tracking-widest text-white/60">
            Your ideas. Our precision.
          </p>

          <h1 className="text-5xl font-bold leading-tight">
            Make every print personal.
          </h1>

          <p className="mt-5 text-base leading-7 text-white/70">
            Create custom designs, manage your orders
            and bring your ideas to life with professional
            printing solutions.
          </p>

          <div className="mt-8 space-y-4">

            {[
              "Real-time product pricing",
              "Personalised artwork editor",
              "Secure online checkout",
              "Digital proof approval",
            ].map(item => (
              <div
                key={item}
                className="flex items-center gap-3"
              >
                <CheckCircle2
                  size={19}
                  className="text-emerald-300"
                />

                <span>{item}</span>
              </div>
            ))}

          </div>

        </div>

        <p className="text-xs text-white/50">
          © {new Date().getFullYear()} PrintForge.
        </p>

      </div>

      {/* Authentication content */}

      <div className="flex flex-col p-6 sm:p-10">

        <Link
          to="/"
          className="flex items-center gap-2 text-sm text-muted hover:text-primary"
        >
          <ArrowLeft size={17} />

          Back to website
        </Link>

        <div className="flex flex-1 items-center justify-center py-10">

          <div className="w-full max-w-[420px]">

            <Link
              to="/"
              className="mb-8 flex items-center gap-2 text-primary lg:hidden"
            >
              <Layers size={30} />

              <span className="text-2xl font-bold">
                PrintForge.
              </span>
            </Link>

            <Outlet />

          </div>

        </div>

      </div>

    </div>
  );
}
