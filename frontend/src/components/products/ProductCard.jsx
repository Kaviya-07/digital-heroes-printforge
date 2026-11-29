import { Link } from "react-router-dom";

import {
  ArrowRight,
  Clock3,
  Package,
  PenTool,
  Layers,
} from "lucide-react";

import ProductImage from "../common/ProductImage";

import {
  getProductImage,
  getProductDivision,
} from "../../utils/productImage";

export default function ProductCard({ product }) {
  const division = getProductDivision(product);

  return (
    <article
      className="group flex h-full flex-col overflow-hidden
        rounded-xl border border-line bg-white
        transition duration-300 hover:-translate-y-1
        hover:shadow-lg"
    >
      <Link
        to={`/products/${product.slug}`}
        className="relative block overflow-hidden"
      >
        <ProductImage
          src={getProductImage(product)}
          alt={product.name}
          className="aspect-[4/3] w-full transition
            duration-500 group-hover:scale-105"
        />

        {product.is_featured && (
          <span className="absolute left-3 top-3
            rounded-full bg-primary px-3 py-1
            text-[11px] font-medium text-white">
            Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="mb-2 text-[11px] font-semibold
          uppercase tracking-wider text-accent">
          {division?.name || "Custom Printing"}
        </p>

        <Link
          to={`/products/${product.slug}`}
          className="text-base font-semibold text-ink
            hover:text-accent"
        >
          {product.name}
        </Link>

        <p className="mt-2 line-clamp-2 min-h-10
          text-sm leading-relaxed text-muted">
          {product.short_description ||
            product.description ||
            "Personalised printing for your requirements."}
        </p>

        <div className="mt-4 grid grid-cols-2
          gap-2 text-xs text-muted">

          <div className="flex items-center gap-2">
            <Package size={15} />
            Min. {product.minimum_quantity || 1} units
          </div>

          <div className="flex items-center gap-2">
            <Clock3 size={15} />
            {product.production_days || 5} working days
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {product.supports_custom_design && (
            <span className="inline-flex items-center
              gap-1 rounded-md bg-accent-light
              px-2 py-1 text-[11px] text-accent">
              <PenTool size={12} />
              Custom design
            </span>
          )}

          {product.supports_variable_data && (
            <span className="inline-flex items-center
              gap-1 rounded-md bg-background
              px-2 py-1 text-[11px] text-muted">
              <Layers size={12} />
              Bulk personalisation
            </span>
          )}
        </div>

        <div className="mt-auto pt-5">
          <div className="mb-3 border-t border-line pt-3">
            <p className="text-xs text-muted">
              Instant pricing based on your requirements
            </p>
          </div>

          <Link
            to={`/products/${product.slug}`}
            className="flex items-center justify-center
              gap-2 rounded-lg bg-primary px-4 py-3
              text-sm font-medium text-white
              transition hover:bg-primary-dark"
          >
            Configure product
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}