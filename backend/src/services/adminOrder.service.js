import {
  supabaseAdmin,
} from "../config/supabase.js";

import ApiError from "../utils/ApiError.js";

function handleDatabaseError(error) {
  if (!error) return;

  if (error.code === "P0001") {
    throw new ApiError(409, error.message);
  }

  console.error(
    "Admin order database error:",
    error.message
  );

  throw new ApiError(
    500,
    "Unable to process the order request."
  );
}

export async function retrieveAdminOrders(filters) {
  const { data, error } = await supabaseAdmin.rpc(
    "get_admin_orders",
    {
      p_search: filters.search,
      p_status: filters.status,
      p_payment_status: filters.paymentStatus,
      p_date_from: filters.dateFrom || null,
      p_date_to: filters.dateTo || null,
      p_page: filters.page,
      p_limit: filters.limit,
    }
  );

  handleDatabaseError(error);

  return data;
}

export async function retrieveAdminOrder(orderId) {
  const { data: order, error } =
    await supabaseAdmin
      .from("orders")
      .select(`
        *,
        profiles!orders_user_id_fkey (
          id,
          full_name,
          phone,
          company_name
        ),
        order_items (*),
        order_addresses (*),
        invoices (*),
        payments (
          id,
          provider,
          status,
          currency,
          amount,
          refunded_amount,
          paid_at,
          created_at
        )
      `)
      .eq("id", orderId)
      .maybeSingle();

  handleDatabaseError(error);

  if (!order) {
    throw new ApiError(404, "Order not found.");
  }

  const { data: history, error: historyError } =
    await supabaseAdmin
      .from("order_status_history")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", {
        ascending: true,
      });

  handleDatabaseError(historyError);

  const items = order.order_items || [];

  const enrichedItems = await Promise.all(
    items.map(async (item) => {
      const [proofResult, productionResult, variableResult, placeholderResult] = await Promise.all([
        supabaseAdmin.from("artwork_proofs").select("id,version_number,proof_reviews(decision,comments,reviewed_at)").eq("order_item_id", item.id).order("version_number", { ascending: false }).limit(1),
        supabaseAdmin.from("production_jobs").select("id,status,job_type,total_units,processed_units,failed_units,created_at").eq("order_item_id", item.id).order("created_at", { ascending: false }),
        supabaseAdmin.from("variable_data_jobs").select("id,status,total_rows,valid_rows,invalid_rows,error_message,validated_at,created_at").eq("order_item_id", item.id).order("created_at", { ascending: false }).limit(20),
        item.supports_variable_data && item.design_version_id
          ? supabaseAdmin.from("design_placeholders").select("id", { count: "exact", head: true }).eq("design_version_id", item.design_version_id)
          : Promise.resolve({ count: 0, error: null }),
      ]);
      handleDatabaseError(proofResult.error);
      handleDatabaseError(productionResult.error);
      handleDatabaseError(variableResult.error);
      handleDatabaseError(placeholderResult.error);

      const latestProof = proofResult.data?.[0];
      const latestReview = latestProof?.proof_reviews?.[0];
      const proofStatus = !item.requires_proof ? "not_required" : !latestProof ? "awaiting_artwork" : latestReview?.decision || "pending_approval";
      const proofApproved = !item.requires_proof || latestReview?.decision === "approved";
      const variableDataRequired = Boolean(item.supports_variable_data && item.design_version_id && placeholderResult.count);
      const variableDataValidated = !variableDataRequired || (variableResult.data || []).some(job => job.status === "validated" && Number(job.total_rows) === Number(item.quantity) && Number(job.valid_rows) === Number(item.quantity) && Number(job.invalid_rows) === 0);
      const noActiveProductionJob = !(productionResult.data || []).some(job => ["queued", "processing"].includes(job.status));
      const productionRequirements = {
        paymentVerified: order.payment_status === "paid",
        latestProofApproved: proofApproved,
        variableDataRequired,
        variableDataValidated,
        orderActive: !order.archived_at && order.status !== "cancelled",
        orderWorkflowReady: order.status === "production",
        noActiveProductionJob,
      };
      const productionEligible = productionRequirements.paymentVerified && productionRequirements.latestProofApproved && productionRequirements.variableDataValidated && productionRequirements.orderActive && productionRequirements.orderWorkflowReady && productionRequirements.noActiveProductionJob;

      return {
        ...item,
        proofApproved,
        proofStatus,
        latestProofVersion: latestProof?.version_number || null,
        latestProofReview: latestReview || null,
        productionRequirements,
        productionEligible,
        variableDataJobs: variableResult.data || [],
        productionJobs: productionResult.data || [],
      };
    })
  );

  return {
    ...order,
    order_items: enrichedItems,
    history: history || [],
  };
}

export async function changeAdminOrderStatus(
  adminId,
  orderId,
  payload
) {
  const { data, error } = await supabaseAdmin.rpc(
    "update_admin_order_status",
    {
      p_admin_id: adminId,
      p_order_id: orderId,
      p_new_status: payload.status,
      p_notes: payload.notes,
    }
  );

  handleDatabaseError(error);

  return data;
}

export async function changeAdminOrderNotes(
  adminId,
  orderId,
  notes
) {
  const { data, error } = await supabaseAdmin.rpc(
    "update_admin_order_notes",
    {
      p_admin_id: adminId,
      p_order_id: orderId,
      p_notes: notes,
    }
  );

  handleDatabaseError(error);

  return data;
}
