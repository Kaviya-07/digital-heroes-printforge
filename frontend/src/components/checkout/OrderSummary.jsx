import {
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import {
  formatCurrency,
} from "../../utils/currency";

export default function OrderSummary({
  summary,
  currency = "GBP",
  children,
}) {
  const data = summary || {};

  const rows = [
    {
      label: "Subtotal",
      amount: data.subtotal || 0,
    },
    {
      label: "Volume discount",
      amount: -(data.discountAmount || 0),
      discount: true,
    },
    {
      label: "Setup fee",
      amount: data.setupAmount || 0,
    },
    {
      label: "Minimum order adjustment",
      amount: data.minimumOrderAdjustment || 0,
      hideWhenZero: true,
    },
    {
      label: "Shipping",
      amount: data.shippingAmount || 0,
      shipping: true,
    },
    {
      label: "VAT",
      amount: data.taxAmount || 0,
    },
  ];

  return (
    <aside className="rounded-xl
      border border-line bg-white p-6">

      <h2 className="text-lg
        font-semibold text-primary">

        Order summary
      </h2>

      <div className="mt-6 space-y-4">
        {rows
          .filter(
            (row) =>
              !row.hideWhenZero ||
              row.amount !== 0
          )
          .map((row) => (
            <div
              key={row.label}
              className="flex items-center
                justify-between gap-3 text-sm"
            >
              <span className="text-muted">
                {row.label}
              </span>

              <span
                className={
                  row.discount
                    ? "font-medium text-accent"
                    : "font-medium text-ink"
                }
              >
                {row.shipping &&
                row.amount === 0
                  ? "Free"
                  : formatCurrency(
                      row.amount,
                      currency
                    )}
              </span>
            </div>
          ))}
      </div>

      <div className="mt-6 border-t
        border-line pt-5">

        <p className="text-sm text-muted">
          Total including VAT
        </p>

        <p className="mt-2 text-3xl
          font-bold text-primary">

          {formatCurrency(
            data.totalAmount || 0,
            currency
          )}
        </p>
      </div>

      {children && (
        <div className="mt-6 space-y-3">
          {children}
        </div>
      )}

      <div className="mt-6 space-y-3
        border-t border-line pt-5">

        <div className="flex items-center
          gap-2 text-xs text-muted">

          <LockKeyhole
            size={16}
            className="text-accent"
          />

          Secure Stripe checkout
        </div>

        <div className="flex items-center
          gap-2 text-xs text-muted">

          <ShieldCheck
            size={16}
            className="text-accent"
          />

          Digital proof before production
        </div>
      </div>
    </aside>
  );
}