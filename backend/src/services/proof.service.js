
import {
  randomUUID,
  createHash,
} from "node:crypto";

import {
  supabaseAdmin,
} from "../config/supabase.js";

import {
  startArtwork,
  getProofOrderItem,
  insertProof,
  getItemProofs,
  getProofById,
  insertProofReview,
} from "../repositories/proof.repository.js";

import ApiError from "../utils/ApiError.js";
import { removePrivateFile } from "./storage.service.js";
import { createSourceSnapshot } from "./production/assetResolver.service.js";

const BUCKET = "order-proofs";

// ==========================================
// VERIFY PROOF ACCESS
// ==========================================

const verifyAccess = (user, item) => {

  if (
    user.role !== "admin" &&
    item.orders.user_id !== user.id
  ) {

    throw new ApiError(
      404,
      "Proof not found"
    );

  }

};

// ==========================================
// NORMALISE PROOF IMAGE
// ==========================================

const prepareProofImage = async file => {

  try {

    const { default: sharp } = await import("sharp");

    const image = sharp(file.buffer, {
      limitInputPixels: 40000000,
      failOn: "error",
    });

    const metadata = await image.metadata();

    if (
      !["png", "jpeg"].includes(metadata.format) ||
      !metadata.width ||
      !metadata.height ||
      (metadata.pages ?? 1) > 1
    ) {
      throw new Error("Invalid image");
    }

    const buffer = await image
      .rotate()
      .resize({
        width: 2400,
        height: 2400,
        fit: "inside",
        withoutEnlargement: true,
      })
      .png()
      .toBuffer();

    if (buffer.length > 10 * 1024 * 1024) {
      throw new Error("Image exceeds limit");
    }

    return buffer;

  } catch {

    throw new ApiError(
      400,
      "Invalid or unsupported proof image"
    );

  }

};

// ==========================================
// CREATE CUSTOMER RESPONSE
// ==========================================

const formatProof = (proof, latestVersion) => {

  const review = Array.isArray(
    proof.proof_reviews
  )
    ? proof.proof_reviews[0]
    : proof.proof_reviews;

  return {
    id: proof.id,
    orderItemId: proof.order_item_id,
    versionNumber: proof.version_number,
    title: proof.title,
    publishedAt: proof.published_at,

    status:
      review?.decision ?? "pending",

    isLatest:
      proof.version_number === latestVersion,

    adminNotes: proof.admin_notes,

    review: review
      ? {
          decision: review.decision,
          comments: review.comments,
          reviewedAt: review.reviewed_at,
        }
      : null,
  };

};

// ==========================================
// START ARTWORK PREPARATION
// ==========================================

export const beginArtwork = async (
  adminId,
  orderId
) => {

  return startArtwork(
    orderId,
    adminId
  );

};

// ==========================================
// UPLOAD AND PUBLISH PROOF
// ==========================================

export const publishProof = async (
  adminId,
  orderItemId,
  input,
  file
) => {

  const item = await getProofOrderItem(
    orderItemId
  );

  if (
    item.orders.payment_status !== "paid" ||
    item.orders.archived_at ||
    !["artwork", "proof"].includes(
      item.orders.status
    )
  ) {

    throw new ApiError(
      409,
      "Order is not ready for proof publication"
    );

  }

  if (!item.requires_proof) {

    throw new ApiError(
      400,
      "This item does not require proof approval"
    );

  }

  const buffer = await prepareProofImage(file);
  if (!item.design_version_id) throw new ApiError(409, "Save a design version before publishing its proof.");
  const source = await createSourceSnapshot(item.design_version_id);

  const checksum = createHash("sha256")
    .update(buffer)
    .digest("hex");

  const storagePath =
    `${item.orders.order_number}/` +
    `${orderItemId}/` +
    `${randomUUID()}.png`;

  const { error: uploadError } =
    await supabaseAdmin.storage
      .from(BUCKET)
      .upload(storagePath, buffer, {
        contentType: "image/png",
        upsert: false,
      });

  if (uploadError) {

    throw new ApiError(
      500,
      "Unable to upload proof image"
    );

  }

  // Database function assigns the next version.

  let proof;
  try {
    proof = await insertProof({
      p_order_item_id: orderItemId,
      p_admin_id: adminId,
      p_title: input.title,
      p_storage_path: storagePath,
      p_file_sha256: checksum,
      p_admin_notes: input.adminNotes ?? null,
      p_source_snapshot: source.snapshot,
      p_source_sha256: source.checksum,
    });
  } catch (error) {
    await removePrivateFile(BUCKET, storagePath).catch(() => {});
    throw error;
  }

  return {
    ...formatProof(
      proof,
      proof.version_number
    ),
    adminNotes: proof.admin_notes,
  };

};

// ==========================================
// LIST PROOF HISTORY
// ==========================================

export const listProofVersions = async (
  user,
  orderItemId
) => {

  const item = await getProofOrderItem(
    orderItemId
  );

  verifyAccess(user, item);

  const proofs = await getItemProofs(
    orderItemId
  );

  const latestVersion =
    proofs[0]?.version_number ?? 0;

  return {
    orderItemId,
    productName: item.product_name,
    orderNumber: item.orders.order_number,
    orderStatus: item.orders.status,
    latestVersion,

    proofs: proofs.map(proof => ({

      ...formatProof(
        proof,
        latestVersion
      ),

    })),
  };

};

// ==========================================
// GET PRIVATE PROOF PREVIEW
// ==========================================

export const retrieveProofPreview = async (
  user,
  proofId
) => {

  const proof = await getProofById(proofId);

  const item = await getProofOrderItem(
    proof.order_item_id
  );

  verifyAccess(user, item);

  const { data, error } =
    await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUrl(
        proof.storage_path,
        300
      );

  if (error || !data?.signedUrl) {

    throw new ApiError(
      500,
      "Unable to generate proof preview"
    );

  }

  return {
    proofId: proof.id,
    versionNumber: proof.version_number,
    previewUrl: data.signedUrl,
    expiresIn: 300,
  };

};

// ==========================================
// APPROVE OR REQUEST CHANGES
// ==========================================

export const reviewArtworkProof = async (
  user,
  proofId,
  input
) => {

  const proof = await getProofById(proofId);

  const item = await getProofOrderItem(
    proof.order_item_id
  );

  if (item.orders.user_id !== user.id) {

    throw new ApiError(
      404,
      "Proof not found"
    );

  }

  if (item.orders.archived_at || item.orders.status === "cancelled") {
    throw new ApiError(409, "Proof review is unavailable for this order.");
  }

  return insertProofReview({
    p_proof_id: proofId,
    p_user_id: user.id,
    p_decision: input.decision,
    p_comments: input.comments ?? null,
  });

};
