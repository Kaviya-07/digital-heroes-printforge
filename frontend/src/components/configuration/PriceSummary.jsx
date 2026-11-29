import {
  Calculator,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

import Button from "../common/Button";

import {
  formatCurrency,
} from "../../utils/currency";

function PriceRow({
  label,
  value,
  highlight = false,
}) {
  return (
    <div className="flex items-center
      justify-between gap-3 text-sm">

      <span className="text-muted">
        {label}
      </span>

      <span
        className={`font-medium tabular-nums ${
          highlight
            ? "text-accent"
            : "text-ink"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export default function PriceSummary({
  pricing,
  loading,
  error,
  isValid,
  onRetry,
}) {
  const currency =
    pricing?.currency || "GBP";

  const money = (value) =>
    formatCurrency(value, currency);

  return (
    <div
      aria-live="polite"
      className="rounded-xl border
        border-line bg-white p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Calculator
          size={21}
          className="text-primary"
        />

        <h3 className="font-semibold text-ink">
          Price summary
        </h3>
      </div>

      {!isValid ? (
        <div className="mt-4 rounded-lg
          bg-background p-5 text-center">

          <p className="text-sm text-muted">
            Complete all required configuration
            fields to calculate your price.
          </p>
        </div>
      ) : loading ? (
        <div className="flex items-center
          justify-center gap-3 py-10 text-muted">

          <LoaderCircle
            size={22}
            className="animate-spin text-accent"
          />

          Calculating price...
        </div>
      ) : error ? (
        <div className="mt-4 rounded-lg
          border border-red-200 bg-red-50 p-4">

          <div className="flex items-start
            gap-2 text-sm text-danger">

            <AlertCircle
              size={18}
              className="shrink-0"
            />

            <span>{error}</span>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={onRetry}
          >
            Recalculate
          </Button>
        </div>
      ) : pricing ? (
        <>
          <div className="mt-5 space-y-4">

            <PriceRow
              label="Quantity"
              value={`${pricing.quantity} units`}
            />

            <PriceRow
              label="Unit price (excl. VAT)"
              value={formatCurrency(
                pricing.unitPrice,
                currency,
                4
              )}
            />

            <PriceRow
              label="Subtotal"
              value={money(pricing.subtotal)}
            />

            <PriceRow
              label={`Volume discount (${
                pricing.discountPercentage || 0
              }%)`}
              value={`−${money(
                pricing.discountAmount
              )}`}
              highlight
            />

            <PriceRow
              label="Setup fee"
              value={money(pricing.setupFee)}
            />

            {Number(
              pricing.minimumOrderAdjustment
            ) > 0 && (
              <PriceRow
                label="Minimum order adjustment"
                value={money(
                  pricing.minimumOrderAdjustment
                )}
              />
            )}

            <div className="border-t
              border-line pt-4">

              <PriceRow
                label="Net amount"
                value={money(pricing.netAmount)}
              />
            </div>

            <PriceRow
              label={`VAT (${
                pricing.taxPercentage || 0
              }%)`}
              value={money(pricing.taxAmount)}
            />
          </div>

          <div className="mt-5 rounded-xl
            bg-primary-light p-5">

            <p className="text-xs font-medium
              text-primary">

              Total including VAT
            </p>

            <p className="mt-2 text-3xl
              font-bold tracking-tight
              text-primary tabular-nums">

              {money(pricing.totalAmount)}
            </p>

            <p className="mt-2 text-xs text-muted">
              {money(
                pricing.effectiveUnitPriceIncludingTax ??
                  Number(pricing.totalAmount) /
                    Number(pricing.quantity)
              )}{" "}
              per unit including VAT
            </p>

            {Number(pricing.discountAmount) > 0 && (
              <p className="mt-3 text-xs
                font-semibold text-accent">

                You save{" "}
                {money(pricing.discountAmount)}{" "}
                before VAT.
              </p>
            )}
          </div>

          <div className="mt-4 flex
            items-start gap-2 text-xs text-muted">

            <ShieldCheck
              size={17}
              className="shrink-0 text-accent"
            />

            <span>
              Price calculated using your current
              product configuration. Final pricing
              will be confirmed during checkout.
            </span>
          </div>
        </>
      ) : (
        <p className="mt-4 text-sm text-muted">
          Pricing is currently unavailable.
        </p>
      )}
    </div>
  );
}