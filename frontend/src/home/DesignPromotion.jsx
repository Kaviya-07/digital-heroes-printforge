
import { Link } from "react-router-dom";

import {
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

import ProductImage from
  "../components/common/ProductImage.jsx";

export default function DesignPromotion() {
  return (
    <section className="page-container py-12 lg:py-16">

      <div className="grid items-center gap-8 overflow-hidden rounded-2xl bg-primary-light p-6 md:p-10 lg:grid-cols-2">

        <ProductImage
          src="/images/home/artwork-editor.webp"
          alt="PrintForge digital artwork editor"
          className="aspect-[4/3] rounded-xl bg-white shadow-sm"
        />

        <div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-accent">
            Make it your own
          </p>

          <h2 className="text-3xl font-bold tracking-tight text-primary md:text-4xl">
            Your personal artwork studio.
          </h2>

          <p className="mt-4 text-sm leading-7 text-muted">
            Create personalised artwork without
            complicated design software.
            Customise your product using our
            online design tools.
          </p>

          <div className="mt-5 space-y-3">

            {[
              "Add text, logos and images",
              "Customise fonts and colours",
              "Choose ready-made design templates",
              "Personalise multiple products using CSV",
              "Review your artwork before printing",
            ].map(item => (

              <div
                key={item}
                className="flex items-center gap-3 text-sm text-primary"
              >

                <CheckCircle2
                  size={18}
                  className="shrink-0 text-accent"
                />

                {item}

              </div>

            ))}

          </div>

          <Link
            to="/products"
            className="
              mt-7 inline-flex items-center gap-2
              rounded-lg bg-primary px-6 py-3
              font-medium text-white
              hover:bg-primary-dark
            "
          >
            Start creating
            <ArrowRight size={17} />
          </Link>

        </div>

      </div>

    </section>
  );
}
