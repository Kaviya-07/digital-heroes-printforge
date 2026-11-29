import { Link } from "react-router-dom";

import {
  ArrowLeft,
  RefreshCw,
} from "lucide-react";

import Button from "../../common/Button";

import {
  formatCurrency,
} from "../../../utils/currency";

export function SalesDate({ value }) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function SalesStatus({ status }) {
  const colors = {
    draft: "bg-gray-100 text-gray-700",
    issued: "bg-blue-50 text-blue-700",
    accepted: "bg-teal-50 text-teal-700",
    converted: "bg-green-50 text-green-700",
    expired: "bg-amber-50 text-amber-700",
    cancelled: "bg-red-50 text-red-700",
    paid: "bg-green-50 text-green-700",
    pending: "bg-amber-50 text-amber-700",
    processing: "bg-blue-50 text-blue-700",
    completed: "bg-green-50 text-green-700",
    failed: "bg-red-50 text-red-700",
    production: "bg-purple-50 text-purple-700",
  };

  return (
    <span className={`inline-flex rounded-full
      px-2.5 py-1 text-xs font-medium capitalize
      ${colors[status] ||
        "bg-gray-100 text-gray-700"}`}>

      {String(status || "Unknown")
        .replaceAll("_", " ")}
    </span>
  );
}

export function DetailsHeader({
  title,
  description,
  backTo,
  backLabel,
  onRefresh,
}) {
  return (
    <div className="space-y-3">

      <Link
        to={backTo}
        className="inline-flex items-center
          gap-2 text-sm font-medium text-accent"
      >
        <ArrowLeft size={16} />
        {backLabel}
      </Link>

      <div className="flex flex-wrap items-start
        justify-between gap-3">

        <div>
          <h1 className="text-3xl
            font-bold text-primary">
            {title}
          </h1>

          <p className="mt-1 text-sm text-muted">
            {description}
          </p>
        </div>

        <Button
          variant="outline"
          onClick={onRefresh}
        >
          <RefreshCw size={16} />
          Refresh
        </Button>
      </div>
    </div>
  );
}

export function DetailsPanel({
  title,
  children,
  className = "",
}) {
  return (
    <section className={`rounded-xl border
      border-line bg-white ${className}`}>

      <h2 className="border-b border-line
        px-5 py-4 font-semibold text-primary">
        {title}
      </h2>

      <div className="p-5">
        {children}
      </div>
    </section>
  );
}

export function DetailField({
  label,
  children,
}) {
  return (
    <div className="flex items-start
      justify-between gap-4 py-2 text-sm">

      <span className="text-muted">
        {label}
      </span>

      <div className="max-w-[65%]
        break-words text-right font-medium">
        {children ?? "—"}
      </div>
    </div>
  );
}

export function SalesMoneySummary({ record }) {
  const rows = [
    ["Subtotal", record.subtotal],
    ["Discount", -Number(record.discount_amount || 0)],
    ["Setup charges", record.setup_amount],
    [
      "Minimum order adjustment",
      record.minimum_order_adjustment,
    ],
    ["Shipping", record.shipping_amount],
    ["VAT", record.tax_amount],
  ];

  return (
    <div>
      {rows.map(([label, value]) => (
        <DetailField
          key={label}
          label={label}
        >
          {formatCurrency(
            value || 0,
            record.currency || "GBP"
          )}
        </DetailField>
      ))}

      <div className="mt-3 flex items-center
        justify-between gap-3 border-t
        border-line pt-4">

        <span className="font-semibold">
          Total including VAT
        </span>

        <span className="text-2xl
          font-bold text-primary">

          {formatCurrency(
            record.total_amount,
            record.currency || "GBP"
          )}
        </span>
      </div>
    </div>
  );
}