import { useState } from "react";

import {
  Check,
  Circle,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

import Button from "../../common/Button";

const stages = [
  ["order", "Order"],
  ["artwork", "Artwork"],
  ["proof", "Proof"],
  ["production", "Production"],
  ["completed", "Completed"],
];

export default function AdminOrderWorkflow({
  order,
  onStatusChange,
  busy,
}) {
  const [notes, setNotes] = useState("");
  const [showCancel, setShowCancel] =
    useState(false);

  const items = order.order_items || [];

  const currentIndex = stages.findIndex(
    ([key]) => key === order.status
  );

  const paid = order.payment_status === "paid";

  const proofsApproved =
    items.length > 0 &&
    items.every(
      (item) =>
        !item.requires_proof ||
        item.proofApproved
    );

  const variableDataValid = items.every(
    item => !item.productionRequirements?.variableDataRequired ||
      item.productionRequirements?.variableDataValidated
  );

  const productionCompleted =
    items.length > 0 &&
    items.every((item) =>
      (item.productionJobs || []).some(
        (job) => job.status === "completed"
      )
    );

  const archived = Boolean(order.archived_at);

  const terminal = [
    "completed",
    "cancelled",
  ].includes(order.status);

  const canCancel =
    !archived &&
    !terminal &&
    [
      "pending",
      "failed",
      "cancelled",
      "refunded",
    ].includes(order.payment_status) &&
    !(order.payments || []).some(
      (payment) =>
        ["pending", "processing"].includes(
          payment.status
        )
    ) &&
    !items.some((item) =>
      (item.productionJobs || []).some(
        (job) =>
          ["queued", "processing"].includes(
            job.status
          )
      )
    );

  let nextAction = null;

  if (order.status === "order") {
    nextAction = {
      status: "artwork",
      label: "Start artwork",
      enabled: paid,
    };
  }

  if (order.status === "proof") {
    nextAction = {
      status: "production",
      label: "Start production",
      enabled: paid && proofsApproved && variableDataValid && !archived,
    };
  }

  if (order.status === "production") {
    nextAction = {
      status: "completed",
      label: "Complete order",
      enabled:
        paid &&
        proofsApproved &&
        variableDataValid &&
        productionCompleted,
    };
  }

  async function submitStatus(status) {
    if (
      busy ||
      archived ||
      terminal
    ) return;

    if (
      status === "cancelled" &&
      !notes.trim()
    ) return;

    const confirmed = window.confirm(
      `Change order ${order.order_number} ` +
      `to ${status}?`
    );

    if (!confirmed) return;

    const success = await onStatusChange(
      status,
      notes.trim()
    );

    if (success) {
      setNotes("");
      setShowCancel(false);
    }
  }

  return (
    <section className="rounded-xl border
      border-line bg-white p-5">

      <h2 className="text-lg font-semibold text-primary">
        Order workflow
      </h2>

      <p className="mt-1 text-sm text-muted">
        Manage the current order stage.
      </p>

      {order.status === "cancelled" ? (
        <div className="mt-5 rounded-lg
          bg-red-50 p-4 text-danger">

          Order cancelled

          {order.cancellation_reason && (
            <p className="mt-2 text-sm">
              {order.cancellation_reason}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto">

          <div className="flex min-w-[460px]
            items-start justify-between gap-2">

            {stages.map(([key, label], index) => (
              <div
                key={key}
                className="flex flex-1
                  items-center gap-2"
              >
                <div className="flex flex-1
                  flex-col items-center gap-2">

                  <div
                    className={`flex h-10 w-10
                      items-center justify-center
                      rounded-full ${
                        index <= currentIndex
                          ? "bg-primary text-white"
                          : "bg-primary-light text-muted"
                      }`}
                  >
                    {index < currentIndex ? (
                      <Check size={19} />
                    ) : (
                      <Circle size={16} />
                    )}
                  </div>

                  <span className="text-xs font-medium">
                    {label}
                  </span>
                </div>

                {index < stages.length - 1 && (
                  <ArrowRight
                    size={16}
                    className="text-muted"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 space-y-3
        rounded-lg bg-background p-4">

        {[
          ["Payment confirmed", paid],
          ["Required proofs approved", proofsApproved],
          ["Required CSV data validated", variableDataValid],
          ["Production jobs completed", productionCompleted],
        ].map(([label, completed]) => (
          <div
            key={label}
            className="flex items-center
              gap-3 text-sm"
          >
            {completed ? (
              <Check
                size={18}
                className="text-accent"
              />
            ) : (
              <Circle
                size={18}
                className="text-muted"
              />
            )}

            {label}
          </div>
        ))}
      </div>

      {order.status === "artwork" && (
        <div className="mt-4 flex items-start
          gap-3 rounded-lg bg-primary-light
          p-4 text-sm text-primary">

          <ShieldCheck
            size={20}
            className="shrink-0"
          />

          <p>
            Publish the required artwork proofs
            through the proof management module.
            The backend will move the order to
            the proof stage.
          </p>
        </div>
      )}

      {nextAction && !nextAction.enabled && (
        <div className="mt-4 flex items-start
          gap-3 rounded-lg bg-amber-50
          p-4 text-sm text-amber-800">

          <AlertCircle
            size={20}
            className="shrink-0"
          />

          Complete the required checks before
          proceeding to the next stage.
        </div>
      )}

      {!terminal && !archived && (
        <div className="mt-5 space-y-3">

          <label className="block text-sm font-medium">
            {showCancel
              ? "Cancellation reason"
              : "Workflow notes (optional)"}
          </label>

          <textarea
            rows={3}
            maxLength={1000}
            value={notes}
            disabled={busy}
            onChange={(event) =>
              setNotes(event.target.value)
            }
            className="w-full rounded-lg
              border border-line p-3 text-sm
              outline-none focus:border-accent"
          />

          {showCancel ? (
            <div className="flex flex-wrap gap-2">

              <Button
                variant="danger"
                loading={busy}
                disabled={
                  busy ||
                  !canCancel ||
                  !notes.trim()
                }
                onClick={() =>
                  submitStatus("cancelled")
                }
              >
                Confirm cancellation
              </Button>

              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setShowCancel(false);
                  setNotes("");
                }}
              >
                Go back
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">

              {nextAction && (
                <Button
                  loading={busy}
                  disabled={
                    busy || !nextAction.enabled
                  }
                  onClick={() =>
                    submitStatus(nextAction.status)
                  }
                >
                  {nextAction.label}
                  <ArrowRight size={16} />
                </Button>
              )}

              {canCancel && (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setNotes("");
                    setShowCancel(true);
                  }}
                >
                  Cancel order
                </Button>
              )}
            </div>
          )}

          {!canCancel && (
            <p className="text-xs text-muted">
              Cancellation is restricted while
              payment or production obligations
              remain unresolved.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
