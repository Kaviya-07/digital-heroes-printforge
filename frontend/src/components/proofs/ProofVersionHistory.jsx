import {
  FileText,
  CheckCircle2,
  Clock3,
  MessageSquare,
} from "lucide-react";

import {
  getProofStatus,
  getProofReview,
} from "../../services/proof.service";

import {
  formatDate,
} from "../../services/account.service";

const statusConfig = {
  approved: {
    label: "Approved",
    icon: CheckCircle2,
    color: "text-accent",
  },

  changes_requested: {
    label: "Changes requested",
    icon: MessageSquare,
    color: "text-amber-700",
  },

  pending: {
    label: "Awaiting approval",
    icon: Clock3,
    color: "text-muted",
  },
};

export default function ProofVersionHistory({
  proofs,
  selectedId,
  onSelect,
}) {
  return (
    <section className="rounded-xl
      border border-line bg-white p-5">

      <h2 className="text-lg font-semibold text-primary">
        Proof version history
      </h2>

      <p className="mt-1 text-sm text-muted">
        View previous and current artwork versions.
      </p>

      <div className="mt-5 space-y-3">

        {proofs.map((proof, index) => {
          const status = getProofStatus(proof);
          const review = getProofReview(proof);

          const config =
            statusConfig[status] ||
            statusConfig.pending;

          const StatusIcon = config.icon;

          const selected =
            selectedId === proof.id;

          return (
            <button
              key={proof.id}
              type="button"
              onClick={() => onSelect(proof.id)}
              className={`w-full rounded-lg
                border p-4 text-left
                transition-colors ${
                  selected
                    ? "border-accent bg-accent-light"
                    : "border-line hover:bg-background"
                }`}
            >
              <div className="flex flex-wrap
                items-start gap-3">

                <div className="rounded-lg
                  bg-white p-2">

                  <FileText
                    size={22}
                    className="text-primary"
                  />
                </div>

                <div className="min-w-32 flex-1">

                  <div className="flex flex-wrap
                    items-center gap-2">

                    <p className="font-semibold text-primary">
                      Version {proof.version_number}
                    </p>

                    {index === 0 && (
                      <span className="rounded
                        bg-primary px-2 py-0.5
                        text-xs text-white">

                        Latest
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-sm text-muted">
                    {proof.title || "Artwork proof"}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {formatDate(
                      proof.published_at ||
                      proof.created_at
                    )}
                  </p>
                </div>

                <div
                  className={`flex items-center
                    gap-1 text-xs ${config.color}`}
                >
                  <StatusIcon size={15} />

                  {index !== 0 && status === "pending"
                    ? "Superseded"
                    : config.label}
                </div>
              </div>

              {review?.comments && (
                <p className="mt-3 border-t
                  border-line pt-3
                  text-sm text-muted">

                  Feedback: {review.comments}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}