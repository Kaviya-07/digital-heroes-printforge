import { useState } from "react";

import {
  CheckCircle2,
  MessageSquare,
  ShieldCheck,
  Clock3,
} from "lucide-react";

import Button from "../common/Button";

import {
  getProofReview,
  submitProofReview,
} from "../../services/proof.service";

import {
  formatDate,
} from "../../services/account.service";

const checklist = [
  "Text and spelling are correct",
  "Artwork and colours are correct",
  "Layout and positioning are correct",
  "Product dimensions are correct",
];

export default function ProofReviewForm({
  proof,
  isLatest,
  onReviewed,
}) {
  const [checked, setChecked] = useState([]);
  const [mode, setMode] = useState("approve");
  const [comments, setComments] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const review = getProofReview(proof);

  function toggleCheck(index) {
    setChecked((previous) =>
      previous.includes(index)
        ? previous.filter(
            (value) => value !== index
          )
        : [...previous, index]
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy || !isLatest || review) return;

    setError("");

    if (
      mode === "approve" &&
      checked.length !== checklist.length
    ) {
      setError("Complete the artwork checklist.");
      return;
    }

    if (
      mode === "changes" &&
      comments.trim().length < 5
    ) {
      setError(
        "Describe the changes you require."
      );
      return;
    }

    if (
      mode === "approve" &&
      !window.confirm(
        `Approve artwork version ${proof.version_number}? This approval cannot be edited.`
      )
    ) {
      return;
    }

    setBusy(true);

    try {
      const result = await submitProofReview(
        proof.id,
        {
          decision:
            mode === "approve"
              ? "approved"
              : "changes_requested",

          comments: comments.trim(),
        }
      );

      onReviewed(result, mode);
    } catch (error) {
      setError(
        error.response?.data?.message ||
        error.message ||
        "Unable to submit review."
      );
    } finally {
      setBusy(false);
    }
  }

  if (review) {
    const approved =
      review.decision === "approved";

    return (
      <section className="rounded-xl
        border border-line bg-white p-5">

        {approved ? (
          <CheckCircle2
            size={36}
            className="text-accent"
          />
        ) : (
          <MessageSquare
            size={36}
            className="text-amber-600"
          />
        )}

        <h2 className="mt-4 text-lg
          font-semibold text-primary">

          {approved
            ? "Artwork approved"
            : "Changes requested"}
        </h2>

        <p className="mt-2 text-sm text-muted">
          {approved
            ? "Your approval has been recorded."
            : "Our team will review your feedback."}
        </p>

        {review.comments && (
          <p className="mt-4 rounded-lg
            bg-background p-3 text-sm">

            {review.comments}
          </p>
        )}

        <p className="mt-4 text-xs text-muted">
          Reviewed on{" "}
          {formatDate(review.reviewed_at)}
        </p>
      </section>
    );
  }

  if (!isLatest) {
    return (
      <section className="rounded-xl
        border border-line bg-white p-5">

        <Clock3
          size={30}
          className="text-muted"
        />

        <h2 className="mt-3 font-semibold text-primary">
          Previous artwork version
        </h2>

        <p className="mt-2 text-sm text-muted">
          Only the latest artwork version can
          be reviewed.
        </p>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border
        border-line bg-white p-5"
    >
      <span className="inline-flex
        rounded-md bg-amber-50 px-3 py-1
        text-xs font-medium text-amber-700">

        Awaiting approval
      </span>

      <h2 className="mt-4 text-xl
        font-semibold text-primary">

        Review your artwork
      </h2>

      <p className="mt-2 text-sm text-muted">
        Carefully review version{" "}
        {proof.version_number} before proceeding.
      </p>

      {proof.admin_notes && (
        <div className="mt-4 rounded-lg
          bg-background p-3">

          <p className="text-xs font-semibold text-primary">
            Artwork team notes
          </p>

          <p className="mt-2 whitespace-pre-wrap
            text-sm text-muted">

            {proof.admin_notes}
          </p>
        </div>
      )}

      <div className="mt-5 grid grid-cols-2
        gap-2 rounded-lg bg-background p-1">

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setMode("approve");
            setError("");
          }}
          className={`rounded-md px-3 py-3
            text-sm font-medium ${
              mode === "approve"
                ? "bg-white text-primary shadow-sm"
                : "text-muted"
            }`}
        >
          Approve
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setMode("changes");
            setError("");
          }}
          className={`rounded-md px-3 py-3
            text-sm font-medium ${
              mode === "changes"
                ? "bg-white text-primary shadow-sm"
                : "text-muted"
            }`}
        >
          Request changes
        </button>
      </div>

      {mode === "approve" && (
        <div className="mt-5 space-y-4">

          {checklist.map((item, index) => (
            <label
              key={item}
              className="flex cursor-pointer
                items-start gap-3 text-sm"
            >
              <input
                type="checkbox"
                checked={checked.includes(index)}
                disabled={busy}
                onChange={() =>
                  toggleCheck(index)
                }
                className="mt-0.5 h-4 w-4
                  accent-[#183B35]"
              />

              {item}
            </label>
          ))}

          <div className="flex items-start
            gap-3 rounded-lg
            bg-primary-light p-3">

            <ShieldCheck
              size={20}
              className="shrink-0 text-primary"
            />

            <p className="text-xs text-primary">
              Your approval will be recorded
              against this artwork version.
              Production can proceed only after
              all required approvals and checks.
            </p>
          </div>
        </div>
      )}

      <div className="mt-5">

        <label
          htmlFor="proof-comments"
          className="mb-2 block text-sm font-medium"
        >
          {mode === "changes"
            ? "Required changes *"
            : "Additional comments (optional)"}
        </label>

        <textarea
          id="proof-comments"
          value={comments}
          disabled={busy}
          required={mode === "changes"}
          maxLength={1000}
          rows={4}
          onChange={(event) =>
            setComments(event.target.value)
          }
          placeholder={
            mode === "changes"
              ? "Describe the changes needed..."
              : "Add any comments..."
          }
          className="w-full rounded-lg
            border border-line p-3
            text-sm outline-none
            focus:border-accent"
        />

        <p className="mt-1 text-right
          text-xs text-muted">

          {comments.length}/1000
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg
            bg-red-50 p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <Button
        type="submit"
        fullWidth
        className="mt-5"
        loading={busy}
        disabled={
          busy ||
          (mode === "approve"
            ? checked.length !== checklist.length
            : comments.trim().length < 5)
        }
      >
        {mode === "approve" ? (
          <CheckCircle2 size={18} />
        ) : (
          <MessageSquare size={18} />
        )}

        {mode === "approve"
          ? "Approve artwork"
          : "Submit change request"}
      </Button>
    </form>
  );
}