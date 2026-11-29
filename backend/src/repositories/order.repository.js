
import { supabaseAdmin } from "../config/supabase.js";
import ApiError from "../utils/ApiError.js";

const checkError = error => {
  if (error) {
    console.error(
      "Order database error:",
      error.code
    );

    throw new ApiError(
      500,
      "Order database operation failed"
    );
  }
};

const checkTransactionError = error => {
  if (error?.code === "P0001") {
    throw new ApiError(
      409,
      "Checkout could not be completed. Refresh your cart or quotation and try again."
    );
  }

  checkError(error);
};

// ==========================================
// CREATE QUOTATION
// ==========================================

export const insertQuote = async payload => {
  const { data, error } = await supabaseAdmin
    .rpc("create_cart_quote", payload);

  checkTransactionError(error);

  return data;
};

// ==========================================
// GET CUSTOMER QUOTATIONS
// ==========================================

export const getCustomerQuotes = async userId => {
  const { data, error } = await supabaseAdmin
    .from("quotes")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", {
      ascending: false,
    })
    .limit(100);

  checkError(error);

  return data;
};

// ==========================================
// GET OWN QUOTATION
// ==========================================

export const getOwnedQuote = async (
  userId,
  quoteId
) => {
  const { data, error } = await supabaseAdmin
    .from("quotes")
    .select(`
      *,
      quote_items(*)
    `)
    .eq("id", quoteId)
    .eq("user_id", userId)
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      404,
      "Quotation not found"
    );
  }

  return data;
};

// ==========================================
// CREATE ORDER
// ==========================================

export const insertOrder = async payload => {
  const { data, error } = await supabaseAdmin
    .rpc(
      "create_order_from_quote",
      payload
    );

  checkTransactionError(error);

  return data;
};

// ==========================================
// GET CUSTOMER ORDER HISTORY
// ==========================================

export const getCustomerOrders = async (
  userId,
  filters
) => {
  const {
    page,
    limit,
    status,
  } = filters;

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabaseAdmin
    .from("orders")
    .select(`
      id,
      order_number,
      status,
      payment_status,
      currency,
      total_amount,
      tax_amount,
      estimated_completion_date,
      created_at,
      completed_at,
      order_items(
        id,
        product_name,
        quantity
      )
    `, {
      count: "exact",
    })
    .eq("user_id", userId);

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error, count } = await query
    .order("created_at", {
      ascending: false,
    })
    .order("id")
    .range(from, to);

  checkError(error);

  return {
    orders: data,

    pagination: {
      page,
      limit,
      totalRecords: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};

// ==========================================
// GET OWN ORDER DETAILS
// ==========================================

export const getOwnedOrder = async (
  userId,
  orderId
) => {
  const { data, error } = await supabaseAdmin
    .from("orders")
    .select(`
      id,
      order_number,
      quote_id,
      status,
      payment_status,
      currency,
      subtotal,
      discount_amount,
      setup_amount,
      minimum_order_adjustment,
      shipping_amount,
      tax_amount,
      total_amount,
      customer_notes,
      estimated_completion_date,
      created_at,
      updated_at,
      completed_at,
      cancelled_at,
      order_items(
        id,
        product_id,
        design_version_id,
        product_name,
        product_code,
        quantity,
        width_mm,
        height_mm,
        material_name,
        configuration,
        requires_proof,
        supports_variable_data,
        unit_price,
        subtotal,
        discount_amount,
        setup_fee,
        minimum_order_adjustment,
        tax_rate,
        tax_amount,
        total_amount,
        customer_notes
      ),
      order_addresses(*),
      invoices(
        id,
        invoice_number,
        status,
        total_amount,
        issued_at
      )
    `)
    .eq("id", orderId)
    .eq("user_id", userId)
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      404,
      "Order not found"
    );
  }

  return data;
};

// ==========================================
// GET CUSTOMER ORDER TRACKING
// ==========================================

export const getOrderTracking = async (
  userId,
  orderId
) => {
  const order = await getOwnedOrder(
    userId,
    orderId
  );

  const { data, error } = await supabaseAdmin
    .from("order_status_history")
    .select(`
      id,
      previous_status,
      new_status,
      created_at
    `)
    .eq("order_id", orderId)
    .order("created_at", {
      ascending: true,
    });

  checkError(error);

  return {
    orderId: order.id,
    orderNumber: order.order_number,
    currentStatus: order.status,
    paymentStatus: order.payment_status,
    estimatedCompletionDate:
      order.estimated_completion_date,
    history: data,
  };
};
