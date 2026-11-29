import {
  Package,
  TrendingUp,
} from "lucide-react";

import {
  formatCurrency,
} from "../../../utils/currency";

export default function TopProducts({
  products = [],
}) {
  return (
    <section className="rounded-xl border
      border-line bg-white p-5">

      <div className="flex items-center
        justify-between">

        <div>
          <h2 className="text-lg font-semibold text-primary">
            Top-performing products
          </h2>

          <p className="mt-1 text-sm text-muted">
            Ranked by paid order item value
          </p>
        </div>

        <TrendingUp
          size={22}
          className="text-accent"
        />
      </div>

      {products.length === 0 ? (
        <div className="py-12 text-center">

          <Package
            size={34}
            className="mx-auto text-muted"
          />

          <p className="mt-3 text-sm text-muted">
            No paid product sales yet.
          </p>
        </div>
      ) : (
        <div className="mt-5 divide-y divide-line">

          {products.map((product, index) => (
            <div
              key={`${product.product_id}-${product.product_name}`}
              className="flex items-center
                gap-3 py-4"
            >
              <div className="flex h-10 w-10
                shrink-0 items-center
                justify-center rounded-lg
                bg-primary-light font-semibold
                text-primary">

                {index + 1}
              </div>

              <div className="min-w-0 flex-1">

                <p className="truncate text-sm
                  font-medium text-primary">

                  {product.product_name}
                </p>

                <p className="mt-1 text-xs text-muted">
                  {Number(product.units_sold || 0)
                    .toLocaleString("en-GB")} units sold
                </p>
              </div>

              <p className="text-sm
                font-semibold text-primary">

                {formatCurrency(product.revenue)}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}