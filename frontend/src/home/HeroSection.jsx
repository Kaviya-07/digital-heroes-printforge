
import { Link } from "react-router-dom";

import {
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

import ProductImage from
  "../components/common/ProductImage.jsx";

export default function HeroSection() {
  return (
    <section className="overflow-hidden bg-primary-light">

      <div className="page-container grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">

        <div>

          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold tracking-wide text-accent">

            <Sparkles size={15} />

            PRINT. PERSONALISE. IMPRESS.

          </div>

          <h1 className="max-w-2xl text-4xl font-bold leading-[1.1] tracking-tight text-primary sm:text-5xl lg:text-6xl">

            Your ideas.

            <span className="block text-accent">
              Our precision.
            </span>

          </h1>

          <p className="mt-5 max-w-lg text-base leading-7 text-muted">

            Professional custom printing,
            personalised products and creative
            artwork solutions. Configure your
            product, get instant pricing and
            bring your designs to life.

          </p>

          <div className="mt-7 flex flex-wrap gap-3">

            <Link
              to="/products"
              className="
                inline-flex items-center gap-2
                rounded-lg bg-primary px-6 py-3.5
                font-medium text-white
                transition-colors
                hover:bg-primary-dark
              "
            >
              Explore products
              <ArrowRight size={18} />
            </Link>

            <Link
              to="/gallery"
              className="
                inline-flex items-center
                rounded-lg border border-primary
                px-6 py-3.5 font-medium
                text-primary hover:bg-white
              "
            >
              View gallery
            </Link>

          </div>

          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3">

            {[
              "Instant pricing",
              "Custom dimensions",
              "Digital proof approval",
            ].map(item => (

              <div
                key={item}
                className="flex items-center gap-1.5 text-xs text-muted"
              >
                <CheckCircle2
                  size={15}
                  className="text-accent"
                />

                {item}

              </div>

            ))}

          </div>

        </div>

        <div className="relative">

          <ProductImage
            src="/images/home/hero.webp"
            alt="PrintForge custom printing products"
            priority
            className="
              aspect-[5/4] rounded-2xl
              bg-white shadow-lg
            "
          />

          <div className="absolute bottom-4 left-4 rounded-xl bg-white px-5 py-4 shadow-lg">

            <p className="text-2xl font-bold text-primary">
              6
            </p>

            <p className="text-xs text-muted">
              Specialist product divisions
            </p>

          </div>

        </div>

      </div>

    </section>
  );
}
