
import {
  supabaseAdmin,
} from "../config/supabase.js";

import ApiError from "../utils/ApiError.js";

const checkError = error => {

  if (error?.code === "P0001" ||
      error?.code === "23505") {

    throw new ApiError(
      409,
      "Proof operation conflicts with the current order status"
    );

  }

  if (error) {

    console.error(
      "Proof database error:",
      error.code
    );

    throw new ApiError(
      500,
      "Proof database operation failed"
    );

  }

};

// ==========================================
// START ARTWORK
// ==========================================

export const startArtwork = async (
  orderId,
  adminId
) => {

  const { data, error } =
    await supabaseAdmin.rpc(
      "start_order_artwork",
      {
        p_order_id: orderId,
        p_admin_id: adminId,
      }
    );

  checkError(error);

  return data;

};

// ==========================================
// GET ORDER ITEM
// ==========================================

export const getProofOrderItem = async (
  orderItemId
) => {

  const { data, error } =
    await supabaseAdmin
      .from("order_items")
      .select(`
        id,
        order_id,
        product_name,
        design_version_id,
        requires_proof,
        orders!inner(
          id,
          user_id,
          order_number,
          status,
          payment_status,
          archived_at
        )
      `)
      .eq("id", orderItemId)
      .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      404,
      "Order item not found"
    );
  }

  return data;

};

// ==========================================
// PUBLISH PROOF
// ==========================================

export const insertProof = async payload => {

  const { data, error } =
    await supabaseAdmin.rpc(
      "publish_artwork_proof",
      payload
    );

  checkError(error);

  return data;

};

// ==========================================
// LIST PROOF VERSIONS
// ==========================================

export const getItemProofs = async (
  orderItemId
) => {

  const { data, error } =
    await supabaseAdmin
      .from("artwork_proofs")
      .select(`
        *,
        proof_reviews(
          id,
          decision,
          comments,
          reviewed_at
        )
      `)
      .eq("order_item_id", orderItemId)
      .order("version_number", {
        ascending: false,
      });

  checkError(error);

  return data;

};

// ==========================================
// GET PROOF DETAILS
// ==========================================

export const getProofById = async proofId => {

  const { data, error } =
    await supabaseAdmin
      .from("artwork_proofs")
      .select(`
        *,
        proof_reviews(
          id,
          decision,
          comments,
          reviewed_at
        )
      `)
      .eq("id", proofId)
      .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      404,
      "Proof not found"
    );
  }

  return data;

};

// ==========================================
// SUBMIT CUSTOMER REVIEW
// ==========================================

export const insertProofReview = async payload => {

  const { data, error } =
    await supabaseAdmin.rpc(
      "submit_proof_review",
      payload
    );

  checkError(error);

  return data;

};
