import { supabaseAdmin } from "../config/supabase.js";
import ApiError from "../utils/ApiError.js";

const resources = {
  divisions: "name",
  categories: "name",
  products: "name",
  materials: "name",
  product_materials: "created_at",
  product_dimensions: "created_at",
  product_options: "sort_order",
  product_option_values: "sort_order",
};

function checkTable(table) {
  if (!Object.hasOwn(resources, table)) {
    throw new ApiError(
      400,
      "Invalid catalogue resource."
    );
  }
}

function checkError(error) {
  if (!error) return;

  if (error.code === "23505") {
    throw new ApiError(
      409,
      "Duplicate record or default selection. Check the existing configuration."
    );
  }

  if (error.code === "23503") {
    throw new ApiError(
      400,
      "Invalid related catalogue record."
    );
  }

  if (error.code === "23514") {
    throw new ApiError(
      400,
      "The configuration violates a database constraint."
    );
  }

  console.error(
    "Catalogue database error:",
    error.message
  );

  throw new ApiError(
    500,
    "Unable to process catalogue request."
  );
}

export async function listCatalogue(table) {
  checkTable(table);

  const records = [];
  const pageSize = 500;

  let offset = 0;

  while (true) {
    const { data, error } = await supabaseAdmin
      .from(table)
      .select("*")
      .order(resources[table], {
        ascending: true,
      })
      .order("id", {
        ascending: true,
      })
      .range(
        offset,
        offset + pageSize - 1
      );

    checkError(error);

    records.push(...(data || []));

    if (!data || data.length < pageSize) {
      break;
    }

    offset += pageSize;
  }

  return records;
}

export async function createCatalogue(
  table,
  payload
) {
  checkTable(table);

  const { data, error } = await supabaseAdmin
    .from(table)
    .insert(payload)
    .select()
    .single();

  checkError(error);

  return data;
}

export async function updateCatalogue(
  table,
  id,
  payload
) {
  checkTable(table);

  const { data, error } = await supabaseAdmin
    .from(table)
    .update(payload)
    .eq("id", id)
    .select()
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      404,
      "Catalogue record not found."
    );
  }

  return data;
}