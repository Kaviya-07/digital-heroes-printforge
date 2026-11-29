
import {
  Calculator,
  Palette,
  FileCheck,
  ShieldCheck,
} from "lucide-react";

const benefits = [
  {
    icon: Calculator,
    title: "Instant pricing",
    description: "Transparent, VAT-inclusive totals",
  },
  {
    icon: Palette,
    title: "Custom artwork",
    description: "Design or upload your own",
  },
  {
    icon: FileCheck,
    title: "Digital proof",
    description: "Review before production",
  },
  {
    icon: ShieldCheck,
    title: "Secure checkout",
    description: "Protected online payments",
  },
];

export default function BenefitsBar() {
  return (
    <section className="border-b border-line bg-white">

      <div className="page-container grid grid-cols-2 gap-5 py-6 lg:grid-cols-4">

        {benefits.map(({
          icon: Icon,
          title,
          description,
        }) => (

          <div
            key={title}
            className="flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left"
          >

            <div className="rounded-xl bg-primary-light p-3 text-primary">
              <Icon size={24} />
            </div>

            <div>

              <h3 className="text-sm font-semibold">
                {title}
              </h3>

              <p className="mt-1 text-xs leading-5 text-muted">
                {description}
              </p>

            </div>

          </div>

        ))}

      </div>

    </section>
  );
}
