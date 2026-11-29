
import { supabaseAdmin } from "../config/supabase.js";
import ApiError from "../utils/ApiError.js";

const checkError = (error) => {
  if (error) {
    throw new ApiError(
      500,
      "Unable to retrieve product information"
    );
  }
};

// ==========================================
// GET ALL DIVISIONS
// ==========================================

export const getDivisions = async () => {
  const { data, error } = await supabaseAdmin
    .from("divisions")
    .select("*")
    .eq("is_active", true)
    .order("sort_order");

  checkError(error);

  return data;
};

// ==========================================
// GET CATEGORIES
// ==========================================

export const getCategories = async (divisionSlug) => {
  let query = supabaseAdmin
    .from("categories")
    .select(`
      *,
      divisions!inner(
        id,
        name,
        slug
      )
    `)
    .eq("is_active", true)
    .eq("divisions.is_active", true)
    .order("sort_order");

  if (divisionSlug) {
    query = query.eq(
      "divisions.slug",
      divisionSlug
    );
  }

  const { data, error } = await query;

  checkError(error);

  return data;
};

// ==========================================
// GET PRODUCTS WITH FILTERS
// ==========================================

export const getProducts = async (filters) => {
  const {
    division,
    category,
    search,
    featured,
    page,
    limit,
  } = filters;

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabaseAdmin
    .from("products")
    .select(`
      *,
      categories!inner(
        id,
        name,
        slug,
        divisions!inner(
          id,
          name,
          slug
        )
      )
    `, {
      count: "exact",
    })
    .eq("is_active", true)
    .eq("categories.is_active", true)
    .eq("categories.divisions.is_active", true);

  if (division) {
    query = query.eq(
      "categories.divisions.slug",
      division
    );
  }

  if (category) {
    query = query.eq(
      "categories.slug",
      category
    );
  }

  if (search) {
    query = query.or(
      `name.ilike.%${search}%,` +
      `product_code.ilike.%${search}%`
    );
  }

  if (featured !== undefined) {
    query = query.eq(
      "is_featured",
      featured === "true"
    );
  }

  const { data, error, count } = await query
    .order("name")
    .order("id")
    .range(from, to);

  checkError(error);

  return {
    products: data,

    pagination: {
      page,
      limit,
      totalRecords: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};

// ==========================================
// GET PRODUCT CONFIGURATION
// ==========================================

export const getProductConfiguration = async (
  identifier,
  field = "id"
) => {
  const { data, error } = await supabaseAdmin
    .from("products")
    .select(`
      *,
      categories!inner(
        id,
        name,
        slug,
        divisions!inner(
          id,
          name,
          slug
        )
      ),
      product_dimensions(*),
      product_materials(
        *,
        materials(*)
      ),
      product_options(
        *,
        product_option_values(*)
      )
    `)
    .eq(field, identifier)
    .eq("is_active", true)
    .eq("categories.is_active", true)
    .eq("categories.divisions.is_active", true)
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(404, "Product not found");
  }

  data.product_materials =
    data.product_materials.filter(
      (item) =>
        item.is_active &&
        item.materials?.is_active
    );

  data.product_options =
    data.product_options
      .filter((item) => item.is_active)
      .sort(
        (a, b) => a.sort_order - b.sort_order
      )
      .map((option) => ({
        ...option,

        product_option_values:
          option.product_option_values
            .filter((value) => value.is_active)
            .sort(
              (a, b) =>
                a.sort_order - b.sort_order
            ),
      }));

  return data;
};

// ==========================================
// GET ACTIVE PRICING RULE
// ==========================================

export const getActivePricingRule = async (
  productId
) => {
  const now = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from("pricing_rules")
    .select(`
      *,
      tax_rates!inner(*),
      volume_discounts(*)
    `)
    .eq("product_id", productId)
    .eq("is_active", true)
    .lte("effective_from", now)
    .or(
      `effective_to.is.null,effective_to.gt.${now}`
    )
    .eq("tax_rates.is_active", true)
    .lte("tax_rates.effective_from", now)
    .or(
      `effective_to.is.null,effective_to.gt.${now}`,
      { referencedTable: "tax_rates" }
    )
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      409,
      "No active pricing rule is available"
    );
  }

  data.volume_discounts =
    data.volume_discounts
      .filter((item) => item.is_active)
      .sort(
        (a, b) =>
          b.minimum_quantity -
          a.minimum_quantity
      );

  return data;
};
