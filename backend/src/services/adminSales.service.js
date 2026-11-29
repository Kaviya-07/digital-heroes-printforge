import { supabaseAdmin } from "../config/supabase.js";
import ApiError from "../utils/ApiError.js";

function checkError(error) {
  if (!error) return;

  console.error("Admin sales error:", error.message);

  throw new ApiError(
    500,
    "Unable to retrieve sales information."
  );
}

function sanitizeSearch(value = "") {
  return String(value)
    .replace(/[^a-zA-Z0-9@._+\-\s]/g, "")
    .replace(/_/g, "\\_")
    .trim()
    .slice(0, 100);
}

async function getRecord(table, id) {
  const { data, error } = await supabaseAdmin
    .from(table)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(404, "Record not found.");
  }

  return data;
}

export async function retrieveSalesSummary() {
  const { data, error } = await supabaseAdmin
    .rpc("get_admin_sales_summary");

  checkError(error);

  return data;
}

export async function retrieveCustomers(filters) {
  const {
    page = 1,
    limit = 10,
    search = "",
    status = "",
  } = filters;

  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from("v_admin_customers")
    .select("*", { count: "exact" });

  const keyword = sanitizeSearch(search);

  if (keyword) {
    query = query.or(
      `full_name.ilike.%${keyword}%,` +
      `email.ilike.%${keyword}%,` +
      `company_name.ilike.%${keyword}%`
    );
  }

  if (status === "paying") {
    query = query.gt("paid_orders", 0);
  }

  if (status === "new") {
    const date = new Date();

    const monthStart = new Date(
      Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        1
      )
    );

    query = query.gte(
      "created_at",
      monthStart.toISOString()
    );
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(offset, offset + limit - 1);

  checkError(error);

  return {
    items: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function retrieveCustomer(id) {
  const customer = await getRecord(
    "v_admin_customers",
    id
  );

  const [orders, quotes, addresses] =
    await Promise.all([

      supabaseAdmin
        .from("orders")
        .select(
          "id,order_number,status,payment_status," +
          "total_amount,currency,created_at"
        )
        .eq("user_id", id)
        .order("created_at", { ascending: false })
        .limit(50),

      supabaseAdmin
        .from("v_admin_quotes")
        .select("*")
        .eq("user_id", id)
        .order("created_at", { ascending: false })
        .limit(50),

      supabaseAdmin
        .from("addresses")
        .select("*")
        .eq("user_id", id)
        .order("created_at", { ascending: false }),

    ]);

  checkError(orders.error);
  checkError(quotes.error);
  checkError(addresses.error);

  return {
    customer,
    orders: orders.data || [],
    quotes: quotes.data || [],
    addresses: addresses.data || [],
  };
}

export async function retrieveQuotes(filters) {
  const {
    page = 1,
    limit = 10,
    search = "",
    status = "",
    customerId,
  } = filters;

  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from("v_admin_quotes")
    .select("*", { count: "exact" });

  const keyword = sanitizeSearch(search);

  if (keyword) {
    query = query.or(
      `quote_number.ilike.%${keyword}%,` +
      `customer_name.ilike.%${keyword}%,` +
      `company_name.ilike.%${keyword}%`
    );
  }

  if (status) {
    query = query.eq("display_status", status);
  }

  if (customerId) {
    query = query.eq("user_id", customerId);
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(offset, offset + limit - 1);

  checkError(error);

  return {
    items: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function retrieveQuote(id) {
  const quote = await getRecord(
    "v_admin_quotes",
    id
  );

  const { data, error } = await supabaseAdmin
    .from("quote_items")
    .select("*")
    .eq("quote_id", id)
    .order("created_at");

  checkError(error);

  return {
    quote,
    items: data || [],
  };
}

export async function cancelQuote(
  adminId,
  quoteId,
  reason
) {
  const { data, error } = await supabaseAdmin
    .rpc("cancel_admin_quote", {
      p_admin_id: adminId,
      p_quote_id: quoteId,
      p_reason: reason,
    });

  if (error) {
    if (error.code === "P0001") {
      throw new ApiError(409, error.message);
    }

    checkError(error);
  }

  return data;
}