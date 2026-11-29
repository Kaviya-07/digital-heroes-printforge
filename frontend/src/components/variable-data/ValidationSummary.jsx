import {
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Package,
} from "lucide-react";

export default function ValidationSummary({
  job,
  requiredRows,
}) {
  const total = Number(job.total_rows || 0);
  const valid = Number(job.valid_rows || 0);
  const invalid = Number(job.invalid_rows || 0);

  const quantity = Number(requiredRows);

  const hasQuantity =
    Number.isInteger(quantity) && quantity > 0;

  const quantityMatches =
    hasQuantity && total === quantity;

  const cards = [
    {
      label: "Total rows",
      value: total,
      icon: FileSpreadsheet,
      color: "text-primary",
    },
    {
      label: "Valid rows",
      value: valid,
      icon: CheckCircle2,
      color: "text-accent",
    },
    {
      label: "Invalid rows",
      value: invalid,
      icon: AlertCircle,
      color: "text-danger",
    },
    {
      label: "Required rows",
      value: hasQuantity ? quantity : "—",
      icon: Package,
      color: "text-primary",
    },
  ];

  const validated =
    job.status === "validated" &&
    invalid === 0 &&
    quantityMatches;

  return (
    <div className="space-y-4">

      <div className="grid grid-cols-2
        gap-3 lg:grid-cols-4">

        {cards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border
                border-line bg-white p-4"
            >
              <Icon size={22} className={item.color} />

              <p className="mt-3 text-xs text-muted">
                {item.label}
              </p>

              <p className={`mt-1 text-2xl
                font-bold ${item.color}`}>

                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {hasQuantity && !quantityMatches && (
        <div className="rounded-lg bg-amber-50
          p-4 text-sm text-amber-800">

          Quantity mismatch. Your order requires
          {" "}{quantity} rows, but the CSV contains
          {" "}{total} rows.
        </div>
      )}

      {invalid > 0 && (
        <div className="rounded-lg bg-red-50
          p-4 text-sm text-danger">

          {invalid} rows contain validation errors.
          Correct your CSV and upload it again.
        </div>
      )}

      {validated && (
        <div className="flex items-start gap-3
          rounded-lg bg-accent-light
          p-4 text-sm text-accent">

          <CheckCircle2
            size={21}
            className="shrink-0"
          />

          <div>
            <p className="font-semibold">
              CSV successfully validated
            </p>

            <p className="mt-1">
              Your data is ready for the next
              artwork preparation stage.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}