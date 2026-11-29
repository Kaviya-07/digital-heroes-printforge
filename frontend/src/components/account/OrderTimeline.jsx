import {
  Check,
  XCircle,
} from "lucide-react";

import {
  formatDate,
} from "../../services/account.service";

const stages = [
  {
    status: "order",
    label: "Order received",
    description: "Your order has been placed.",
  },
  {
    status: "artwork",
    label: "Artwork review",
    description: "Our team reviews your artwork.",
  },
  {
    status: "proof",
    label: "Proof stage",
    description: "Digital proof review and approval.",
  },
  {
    status: "production",
    label: "Production",
    description: "Your products are being manufactured.",
  },
  {
    status: "completed",
    label: "Completed",
    description: "Your order is complete.",
  },
];

export default function OrderTimeline({
  status,
  history = [],
}) {
  const currentIndex = stages.findIndex(
    (stage) => stage.status === status
  );

  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-3
        rounded-xl border border-red-100
        bg-red-50 p-5 text-danger">

        <XCircle size={24} />

        This order has been cancelled.
      </div>
    );
  }

  return (
    <section className="rounded-xl
      border border-line bg-white p-6">

      <h2 className="text-lg font-semibold text-primary">
        Order tracking
      </h2>

      <div className="mt-6">
        {stages.map((stage, index) => {
          const completed =
            index < currentIndex ||
            status === "completed";

          const active =
            index === currentIndex &&
            status !== "completed";

          const entry = [...history]
            .reverse()
            .find(
              (item) =>
                item.new_status === stage.status
            );

          return (
            <div
              key={stage.status}
              className="flex gap-4"
            >
              <div className="flex flex-col items-center">

                <div
                  className={`flex h-9 w-9
                    items-center justify-center
                    rounded-full text-sm ${
                      completed
                        ? "bg-accent text-white"
                        : active
                        ? "bg-primary text-white"
                        : "bg-background text-muted"
                    }`}
                >
                  {completed ? (
                    <Check size={18} />
                  ) : (
                    index + 1
                  )}
                </div>

                {index < stages.length - 1 && (
                  <div
                    className={`min-h-12 w-0.5 flex-1 ${
                      completed
                        ? "bg-accent"
                        : "bg-line"
                    }`}
                  />
                )}
              </div>

              <div className="flex-1 pb-7">
                <p className="font-semibold text-primary">
                  {stage.label}
                </p>

                <p className="mt-1 text-xs text-muted">
                  {stage.description}
                </p>

                {entry && (
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(entry.created_at)}
                  </p>
                )}

                {active && (
                  <p className="mt-2 text-xs
                    font-medium text-accent">

                    Current stage
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}