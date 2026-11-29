import {
  Package,
  Clock3,
  Printer,
  ShieldCheck,
  PenTool,
  Layers,
} from "lucide-react";

import ProductImage from "../common/ProductImage";

import {
  getProductImage,
  getProductDivision,
} from "../../utils/productImage";

export default function ProductOverview({
  product,
}) {
  const division = getProductDivision(product);

  const specifications = [
    {
      icon: Package,
      label: "Minimum order",
      value: `${product.minimum_quantity} units`,
    },
    {
      icon: Clock3,
      label: "Production time",
      value: `${product.production_days} working days`,
    },
    {
      icon: Printer,
      label: "Print resolution",
      value: `${product.print_dpi || 300} DPI`,
    },
    {
      icon: ShieldCheck,
      label: "Digital proof",
      value: product.requires_proof
        ? "Approval required"
        : "Not required",
    },
  ];

  return (
    <div className="space-y-5">

      <div className="overflow-hidden rounded-2xl
        border border-line bg-white">

        <ProductImage
          src={getProductImage(product)}
          alt={product.name}
          priority
          className="aspect-[4/3] w-full"
        />
      </div>

      <div className="rounded-xl border
        border-line bg-white p-5 sm:p-6">

        <p className="text-xs font-semibold
          uppercase tracking-widest text-accent">

          {division?.name || "Custom Printing"}
        </p>

        <h1 className="mt-3 text-2xl font-bold
          tracking-tight text-primary sm:text-3xl">

          {product.name}
        </h1>

        <p className="mt-2 text-xs text-muted">
          Product code: {product.product_code}
        </p>

        <p className="mt-4 text-sm
          leading-relaxed text-muted">

          {product.description ||
            product.short_description}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {product.supports_custom_design && (
            <span className="flex items-center gap-2
              rounded-md bg-accent-light px-3
              py-2 text-xs text-accent">

              <PenTool size={14} />
              Custom artwork
            </span>
          )}

          {product.supports_variable_data && (
            <span className="flex items-center gap-2
              rounded-md bg-background px-3
              py-2 text-xs text-muted">

              <Layers size={14} />
              Bulk personalisation
            </span>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1
          gap-4 border-t border-line pt-5
          sm:grid-cols-2">

          {specifications.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="flex items-center gap-3"
              >
                <div className="flex h-10 w-10
                  shrink-0 items-center
                  justify-center rounded-lg
                  bg-primary-light text-primary">

                  <Icon size={19} />
                </div>

                <div>
                  <p className="text-xs text-muted">
                    {item.label}
                  </p>

                  <p className="mt-1 text-sm
                    font-medium text-ink">
                    {item.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border
        border-line bg-white p-5">

        <h2 className="font-semibold text-ink">
          Artwork specifications
        </h2>

        <div className="mt-4 divide-y
          divide-line text-sm">

          <div className="flex justify-between py-3">
            <span className="text-muted">
              Print resolution
            </span>

            <span>
              {product.print_dpi || 300} DPI
            </span>
          </div>

          <div className="flex justify-between py-3">
            <span className="text-muted">
              Bleed allowance
            </span>

            <span>
              {product.bleed_mm ?? 3} mm
            </span>
          </div>

          <div className="flex justify-between py-3">
            <span className="text-muted">
              Safe margin
            </span>

            <span>
              {product.safe_margin_mm ?? 3} mm
            </span>
          </div>

          {product.supports_artwork_upload && (
            <div className="flex justify-between py-3">
              <span className="text-muted">
                Upload formats
              </span>

              <span>PDF, SVG, AI, PNG</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}