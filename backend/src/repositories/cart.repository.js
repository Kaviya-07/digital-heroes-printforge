
import { supabaseAdmin } from "../config/supabase.js";
import ApiError from "../utils/ApiError.js";

const checkError = error => {
  if (error) {
    console.error("Cart database error:", error.code);

    throw new ApiError(
      500,
      "Cart database operation failed"
    );
  }
};

// ==========================================
// GET ACTIVE CART
// ==========================================

export const getActiveCart = async userId => {
  const { data, error } = await supabaseAdmin
    .from("carts")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  checkError(error);

  return data;
};

// ==========================================
// CREATE ACTIVE CART
// ==========================================

export const getOrCreateCart = async userId => {
  const existingCart = await getActiveCart(userId);

  if (existingCart) {
    return existingCart;
  }

  const { data, error } = await supabaseAdmin
    .from("carts")
    .insert({
      user_id: userId,
      status: "active",
      currency: "GBP",
    })
    .select()
    .single();

  // Handle simultaneous cart creation requests.

  if (error?.code === "23505") {
    const cart = await getActiveCart(userId);

    if (cart) {
      return cart;
    }
  }

  checkError(error);

  return data;
};

// ==========================================
// GET CART ITEMS
// ==========================================

export const getCartItems = async cartId => {
  const { data, error } = await supabaseAdmin
    .from("cart_items")
    .select(`
      *,
      products(
        id,
        name,
        slug,
        product_code,
        image_url
      ),
      materials(
        id,
        name
      )
    `)
    .eq("cart_id", cartId)
    .order("created_at", {
      ascending: true,
    });

  checkError(error);

  return data;
};

// ==========================================
// GET SINGLE CART ITEM
// ==========================================

export const getCartItem = async (
  cartId,
  itemId
) => {
  const { data, error } = await supabaseAdmin
    .from("cart_items")
    .select("*")
    .eq("cart_id", cartId)
    .eq("id", itemId)
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      404,
      "Cart item not found"
    );
  }

  return data;
};

// ==========================================
// INSERT CART ITEM
// ==========================================

export const insertCartItem = async payload => {
  const { data, error } = await supabaseAdmin
    .from("cart_items")
    .insert(payload)
    .select()
    .single();

  checkError(error);

  return data;
};

// ==========================================
// UPDATE CART ITEM
// ==========================================

export const updateCartItem = async (
  cartId,
  itemId,
  updates
) => {
  const { data, error } = await supabaseAdmin
    .from("cart_items")
    .update(updates)
    .eq("cart_id", cartId)
    .eq("id", itemId)
    .select()
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      404,
      "Cart item not found"
    );
  }

  return data;
};

// ==========================================
// REMOVE CART ITEM
// ==========================================

export const removeCartItem = async (
  cartId,
  itemId
) => {
  const { data, error } = await supabaseAdmin
    .from("cart_items")
    .delete()
    .eq("cart_id", cartId)
    .eq("id", itemId)
    .select("id")
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      404,
      "Cart item not found"
    );
  }

  return data;
};

// ==========================================
// CLEAR CART
// ==========================================

export const removeAllCartItems = async cartId => {
  const { error } = await supabaseAdmin
    .from("cart_items")
    .delete()
    .eq("cart_id", cartId);

  checkError(error);
};

// ==========================================
// VERIFY DESIGN VERSION OWNERSHIP
// ==========================================

export const verifyDesignVersion = async ({
  userId,
  designVersionId,
  productId,
  widthMm,
  heightMm,
}) => {
  const { data, error } = await supabaseAdmin
    .from("design_versions")
    .select(`
      id,
      width_mm,
      height_mm,
      validation_status,
      customer_designs!inner(
        id,
        user_id,
        product_id,
        status
      )
    `)
    .eq("id", designVersionId)
    .eq("customer_designs.user_id", userId)
    .eq(
      "customer_designs.product_id",
      productId
    )
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError(
      400,
      "Invalid design version"
    );
  }

  if (
    data.customer_designs.status === "archived"
  ) {
    throw new ApiError(
      400,
      "Archived design cannot be used"
    );
  }

  if (
    Number(data.width_mm) !== widthMm ||
    Number(data.height_mm) !== heightMm
  ) {
    throw new ApiError(
      400,
      "Artwork dimensions do not match product dimensions"
    );
  }

  if (data.validation_status === "invalid") {
    throw new ApiError(
      400,
      "Selected artwork is invalid"
    );
  }

  return data;
};
