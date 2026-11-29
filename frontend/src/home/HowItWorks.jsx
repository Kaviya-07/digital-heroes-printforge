
import {
  Package,
  Palette,
  FileCheck,
  Printer,
} from "lucide-react";

const steps = [
  {
    icon: Package,
    title: "Choose your product",
    description:
      "Select your product, dimensions, material and quantity. Get your price instantly.",
  },
  {
    icon: Palette,
    title: "Create your artwork",
    description:
      "Use the online artwork editor, select a template or upload your own design.",
  },
  {
    icon: FileCheck,
    title: "Approve your proof",
    description:
      "Complete checkout and review your digital proof where required.",
  },
  {
    icon: Printer,
    title: "Production",
    description:
      "Approved artwork is prepared for professional printing and production.",
  },
];

export default function HowItWorks() {
  return (
    <section className="bg-primary text-white">

      <div className="page-container py-12 lg:py-16">

        <div className="mx-auto mb-10 max-w-2xl text-center">

          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-emerald-200">
            Simple ordering process
          </p>

          <h2 className="text-3xl font-bold">
            From idea to finished product
          </h2>

          <p className="mt-3 text-sm leading-6 text-white/70">
            A straightforward process from
            product configuration to production.
          </p>

        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {steps.map(({
            icon: Icon,
            title,
            description,
          }, index) => (

            <div
              key={title}
              className="
                rounded-xl border
                border-white/10
                bg-white/5 p-6
              "
            >

              <div className="mb-5 flex items-center justify-between">

                <div className="rounded-xl bg-white/10 p-3">
                  <Icon size={27} />
                </div>

                <span className="text-3xl font-bold text-white/20">
                  0{index + 1}
                </span>

              </div>

              <h3 className="text-base font-semibold">
                {title}
              </h3>

              <p className="mt-3 text-sm leading-6 text-white/65">
                {description}
              </p>

            </div>

          ))}

        </div>

      </div>

    </section>
  );
}
