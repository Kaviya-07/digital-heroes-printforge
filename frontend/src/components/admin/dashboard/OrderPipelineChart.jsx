import { Link } from "react-router-dom";

const stages = [
  {
    key: "order",
    label: "Order received",
    color: "#64748B",
  },
  {
    key: "artwork",
    label: "Artwork",
    color: "#8B5CF6",
  },
  {
    key: "proof",
    label: "Proof approval",
    color: "#D97706",
  },
  {
    key: "production",
    label: "Production",
    color: "#2563EB",
  },
  {
    key: "completed",
    label: "Completed",
    color: "#168477",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    color: "#DC2626",
  },
];

export default function OrderPipelineChart({
  data = [],
}) {
  const counts = Object.fromEntries(
    data.map((item) => [
      item.status,
      Number(item.count || 0),
    ])
  );

  const total = stages.reduce(
    (sum, stage) =>
      sum + (counts[stage.key] || 0),
    0
  );

  return (
    <section className="rounded-xl border
      border-line bg-white p-5">

      <div className="flex items-center
        justify-between gap-3">

        <div>
          <h2 className="text-lg font-semibold text-primary">
            Order pipeline
          </h2>

          <p className="mt-1 text-sm text-muted">
            Current order distribution
          </p>
        </div>

        <Link
          to="/admin/orders"
          className="text-xs font-medium text-accent"
        >
          View orders
        </Link>
      </div>

      <div className="mt-6 space-y-5">

        {stages.map((stage) => {
          const count = counts[stage.key] || 0;

          const percentage = total
            ? (count / total) * 100
            : 0;

          return (
            <div key={stage.key}>

              <div className="mb-2 flex
                items-center justify-between
                text-sm">

                <span className="text-muted">
                  {stage.label}
                </span>

                <span className="font-semibold text-primary">
                  {count}
                </span>
              </div>

              <div className="h-2.5 overflow-hidden
                rounded-full bg-background">

                <div
                  className="h-full rounded-full
                    transition-all"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: stage.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex justify-between
        border-t border-line pt-4 text-sm">

        <span className="text-muted">
          Total orders
        </span>

        <span className="font-bold text-primary">
          {total}
        </span>
      </div>
    </section>
  );
}