
import {
  supabaseAdmin,
} from "../config/supabase.js";

import ApiError from "../utils/ApiError.js";

const checkError = error => {

  if (error?.code === "P0001") {

    throw new ApiError(
      409,
      "CSV operation conflicts with the current order"
    );

  }

  if (error) {

    console.error(
      "Variable data error:",
      error.code
    );

    throw new ApiError(
      500,
      "Variable data operation failed"
    );

  }

};

// ==========================================
// GET ORDER ITEM
// ==========================================

export const getVariableOrderItem = async id => {

  const { data, error } =
    await supabaseAdmin
      .from("order_items")
      .select(`
        id,
        order_id,
        product_name,
        quantity,
        design_version_id,
        supports_variable_data,
        orders!inner(
          id,
          user_id,
          order_number,
          status,
          payment_status
        )
      `)
      .eq("id", id)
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
// GET ARTWORK PLACEHOLDERS
// ==========================================

export const getDesignPlaceholders =
  async designVersionId => {

    const { data, error } =
      await supabaseAdmin
        .from("design_placeholders")
        .select("*")
        .eq(
          "design_version_id",
          designVersionId
        )
        .order("field_key");

    checkError(error);

    return data;

  };

// ==========================================
// CREATE CSV JOB
// ==========================================

export const createVariableJob = async payload => {

  const { data, error } =
    await supabaseAdmin.rpc(
      "create_variable_data_job",
      payload
    );

  checkError(error);

  return data;

};

// ==========================================
// GET CSV JOB
// ==========================================

export const getVariableJob = async jobId => {

  const { data, error } =
    await supabaseAdmin
      .from("variable_data_jobs")
      .select("*")
      .eq("id", jobId)
      .maybeSingle();

  checkError(error);

  if (!data) {

    throw new ApiError(
      404,
      "CSV job not found"
    );

  }

  return data;

};

// ==========================================
// LIST CSV JOBS
// ==========================================

export const getItemVariableJobs =
  async orderItemId => {

    const { data, error } =
      await supabaseAdmin
        .from("variable_data_jobs")
        .select("*")
        .eq("order_item_id", orderItemId)
        .order("created_at", {
          ascending: false,
        });

    checkError(error);

    return data;

  };

// ==========================================
// GET PAGINATED CSV ROWS
// ==========================================

export const getVariableRows = async (
  jobId,
  filters
) => {

  const from =
    (filters.page - 1) * filters.limit;

  const to =
    from + filters.limit - 1;

  let query = supabaseAdmin
    .from("variable_data_rows")
    .select("*", { count: "exact" })
    .eq("variable_data_job_id", jobId);

  if (filters.status) {

    query = query.eq(
      "validation_status",
      filters.status
    );

  }

  const { data, error, count } =
    await query
      .order("row_number")
      .range(from, to);

  checkError(error);

  return {
    rows: data,

    pagination: {
      page: filters.page,
      limit: filters.limit,
      totalRecords: count,
      totalPages: Math.ceil(
        count / filters.limit
      ),
    },
  };

};
