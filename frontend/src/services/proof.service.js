import api from "./api";

export async function getItemProofs(orderItemId) {
  const response = await api.get(
    `/proofs/items/${orderItemId}`
  );

  return response.data.data;
}

export async function getProofPreview(proofId) {
  const response = await api.get(
    `/proofs/${proofId}/preview`
  );

  return response.data.data;
}

export async function submitProofReview(
  proofId,
  payload
) {
  const response = await api.post(
    `/proofs/${proofId}/review`,
    payload
  );

  return response.data.data;
}

export function normalizeProofs(result) {
  const proofs = Array.isArray(result)
    ? result
    : result?.proofs || result?.items || [];

  return [...proofs].map(proof => {
    const review = proof.review || proof.proof_reviews?.[0] || null;
    return {
      ...proof,
      order_item_id: proof.order_item_id || proof.orderItemId,
      version_number: proof.version_number ?? proof.versionNumber,
      published_at: proof.published_at || proof.publishedAt,
      admin_notes: proof.admin_notes || proof.adminNotes,
      isLatest: proof.isLatest ?? proof.is_latest,
      proof_reviews: review ? [{
        decision: review.decision,
        comments: review.comments,
        reviewed_at: review.reviewed_at || review.reviewedAt,
      }] : [],
    };
  }).sort((a, b) => Number(b.version_number) - Number(a.version_number));
}

export function getProofReview(proof) {
  const review =
    proof?.proof_reviews ||
    proof?.reviews ||
    proof?.review;

  return Array.isArray(review)
    ? review[0] || null
    : review || null;
}

export function getProofStatus(proof) {
  return (
    getProofReview(proof)?.decision ||
    "pending"
  );
}
