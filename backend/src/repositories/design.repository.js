import { supabaseAdmin } from "../config/supabase.js";
import ApiError from "../utils/ApiError.js";

const checkError = error => {
  if (error) {
    console.error("Design database operation failed", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });

    throw new ApiError(
      500,
      "Design database operation failed"
    );
  }
};

// GET ACTIVE TEMPLATES

export const getTemplates = async productId => {
  let query = supabaseAdmin
    .from("design_templates")
    .select(`
      id,
      product_id,
      name,
      description,
      width_mm,
      height_mm,
      supports_variable_data,
      is_featured,
      products!inner(
        id,
        is_active
      )
    `)
    .eq("is_active", true)
    .eq("products.is_active", true)
    .order("created_at", {
      ascending: false,
    })
    .limit(100);

  if (productId) {
    query = query.eq("product_id", productId);
  }

  const { data, error } = await query;

  checkError(error);

  return data;
};

// GET TEMPLATE DETAILS

export const getTemplateById = async id => {
  const { data, error } = await supabaseAdmin
    .from("design_templates")
    .select(`
      *,
      template_placeholders(*),
      products!inner(id, is_active)
    `)
    .eq("id", id)
    .eq("is_active", true)
    .eq("products.is_active", true)
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(404, "Template not found");
  }

  return data;
};

// CREATE DESIGN

export const insertDesign = async payload => {
  const { data, error } = await supabaseAdmin
    .from("customer_designs")
    .insert(payload)
    .select()
    .single();

  checkError(error);

  return data;
};

// LIST CUSTOMER DESIGNS

export const getCustomerDesigns = async userId => {
  const { data, error } = await supabaseAdmin
    .from("customer_designs")
    .select(`
      *,
      products(
        id,
        name,
        slug,
        image_url
      )
    `)
    .eq("user_id", userId)
    .neq("status", "archived")
    .order("updated_at", {
      ascending: false,
    })
    .limit(100);

  checkError(error);

  return data;
};

// GET OWN DESIGN

export const getOwnedDesign = async (
  designId,
  userId
) => {
  const { data, error } = await supabaseAdmin
    .from("customer_designs")
    .select("*")
    .eq("id", designId)
    .eq("user_id", userId)
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(404, "Design not found");
  }

  return data;
};

// UPDATE OWN DESIGN

export const updateOwnedDesign = async (
  designId,
  userId,
  updates
) => {
  const { data, error } = await supabaseAdmin
    .from("customer_designs")
    .update(updates)
    .eq("id", designId)
    .eq("user_id", userId)
    .in("status", ["draft", "saved", "archived"])
    .select()
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      409,
      "Design cannot be updated"
    );
  }

  return data;
};

// GET DESIGN VERSIONS

export const getDesignVersions = async designId => {
  const { data, error } = await supabaseAdmin
    .from("design_versions")
    .select(`
      *,
      design_assets(
        artwork_upload_id,
        asset_type,
        canvas_object_id
      )
    `)
    .eq("design_id", designId)
    .order("version_number", {
      ascending: false,
    })
    .limit(100);

  checkError(error);

  return data;
};

// CREATE VERSION THROUGH DATABASE FUNCTION

export const insertDesignVersion = async payload => {
  const { data, error } = await supabaseAdmin
    .rpc("create_customer_design_version", payload);

  if (error) {
    if (error.code === "P0001") {
      throw new ApiError(
        409,
        "Design version could not be saved. Check design status and artwork ownership."
      );
    }

    if (error.code === "PGRST202" || error.code === "42883") {
      throw new ApiError(
        500,
        "Design version database function is missing. Apply database migration 009_design_version_function.sql."
      );
    }

    checkError(error);
  }

  return data;
};
