
const statusStyles = {
  active: "bg-green-50 text-green-700",
  paid: "bg-green-50 text-green-700",
  approved: "bg-green-50 text-green-700",
  completed: "bg-green-50 text-green-700",
  validated: "bg-green-50 text-green-700",

  pending: "bg-amber-50 text-amber-700",
  proof: "bg-amber-50 text-amber-700",
  changes_requested: "bg-orange-50 text-orange-700",

  order: "bg-blue-50 text-blue-700",
  processing: "bg-blue-50 text-blue-700",
  artwork: "bg-violet-50 text-violet-700",
  production: "bg-teal-50 text-teal-700",

  failed: "bg-red-50 text-red-700",
  invalid: "bg-red-50 text-red-700",
  validation_failed: "bg-red-50 text-red-700",
  cancelled: "bg-red-50 text-red-700",

  draft: "bg-gray-100 text-gray-600",
  archived: "bg-gray-100 text-gray-600",
};

export default function Badge({
  status = "pending",
  label,
}) {
  const key = String(status).toLowerCase();

  const displayLabel =
    label || key.replaceAll("_", " ");

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        rounded-md px-2.5 py-1
        text-xs font-medium capitalize
        ${statusStyles[key] || "bg-gray-100 text-gray-600"}
      `}
    >
      <span
        className="
          h-1.5 w-1.5 rounded-full
          bg-current
        "
      />

      {displayLabel}
    </span>
  );
}
