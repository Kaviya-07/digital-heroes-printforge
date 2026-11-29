const statuses = {
  draft: ["Draft", "bg-gray-100 text-gray-700"],
  issued: ["Issued", "bg-blue-50 text-blue-700"],
  accepted: ["Accepted", "bg-green-50 text-green-700"],
  converted: ["Converted", "bg-green-50 text-green-700"],
  expired: ["Expired", "bg-gray-100 text-gray-600"],
  order: ["Order received", "bg-blue-50 text-blue-700"],
  artwork: ["Artwork review", "bg-purple-50 text-purple-700"],
  proof: ["Proof stage", "bg-amber-50 text-amber-700"],
  production: ["In production", "bg-indigo-50 text-indigo-700"],
  completed: ["Completed", "bg-green-50 text-green-700"],
  cancelled: ["Cancelled", "bg-red-50 text-red-700"],
  pending: ["Pending", "bg-amber-50 text-amber-700"],
  processing: ["Processing", "bg-blue-50 text-blue-700"],
  paid: ["Paid", "bg-green-50 text-green-700"],
  failed: ["Failed", "bg-red-50 text-red-700"],
  refunded: ["Refunded", "bg-gray-100 text-gray-700"],
  partially_refunded: [
    "Partially refunded",
    "bg-gray-100 text-gray-700",
  ],
  saved: ["Saved", "bg-green-50 text-green-700"],
  submitted: ["Submitted", "bg-blue-50 text-blue-700"],
  archived: ["Archived", "bg-gray-100 text-gray-700"],
  void: ["Void", "bg-red-50 text-red-700"],
};

export default function OrderStatus({
  status,
}) {
  const [label, style] =
    statuses[status] || [
      status || "Unknown",
      "bg-gray-100 text-gray-700",
    ];

  return (
    <span
      className={`inline-flex rounded-md
        px-2.5 py-1 text-xs
        font-medium ${style}`}
    >
      {label}
    </span>
  );
}