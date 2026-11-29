
import Decimal from "decimal.js";

import {
  getActiveCart,
  getOrCreateCart,
  getCartItems,
  getCartItem,
  insertCartItem,
  updateCartItem,
  removeCartItem,
  removeAllCartItems,
  verifyDesignVersion,
} from "../repositories/cart.repository.js";

import {
  calculateProductPrice,
} from "./pricing.service.js";

import ApiError from "../utils/ApiError.js";

const money = value =>
  new Decimal(value).toFixed(
    2,
    Decimal.ROUND_HALF_UP
  );

const sum = (items, field) =>
  items.reduce(
    (total, item) =>
      total.plus(item.pricing[field] ?? 0),
    new Decimal(0)
  );

// ==========================================
// CALCULATE CART SUMMARY
// ==========================================

export const calculateCartSummary = items => {
  return {
    itemCount: items.length,

    totalQuantity: items.reduce(
      (total, item) =>
        total + Number(item.quantity),
      0
    ),

    subtotal: money(
      sum(items, "subtotal")
    ),

    discountAmount: money(
      sum(items, "discountAmount")
    ),

    setupAmount: money(
      sum(items, "setupFee")
    ),

    minimumOrderAdjustment: money(
      sum(items, "minimumOrderAdjustment")
    ),

    netAmount: money(
      sum(items, "netAmount")
    ),

    taxAmount: money(
      sum(items, "taxAmount")
    ),

    totalAmount: money(
      sum(items, "totalAmount")
    ),

    shippingAmount: null,

    shippingCalculated: false,

    currency: "GBP",
  };
};

// ==========================================
// CONVERT CART ITEM TO PRICING REQUEST
// ==========================================

const toPricingInput = item => ({
  productId: item.product_id,

  materialId: item.material_id,

  widthMm: Number(item.width_mm),

  heightMm: Number(item.height_mm),

  quantity: Number(item.quantity),

  options: item.configuration?.options ?? [],
});

// ==========================================
// GET CUSTOMER CART
// ==========================================

export const retrieveCart = async userId => {
  const cart = await getActiveCart(userId);

  if (!cart) {
    return {
      cartId: null,
      items: [],
      summary: calculateCartSummary([]),
      canCheckout: false,
    };
  }

  const cartItems = await getCartItems(cart.id);

  const items = [];

  for (const item of cartItems) {
    try {
      const result = await calculateProductPrice(
        toPricingInput(item)
      );

      if (
        result.pricing.currency !== cart.currency
      ) {
        throw new ApiError(
          409,
          "Product currency does not match cart"
        );
      }

      let artworkReady = false;

      if (item.design_version_id) {
        await verifyDesignVersion({
          userId,

          designVersionId:
            item.design_version_id,

          productId: item.product_id,

          widthMm: Number(item.width_mm),

          heightMm: Number(item.height_mm),
        });

        artworkReady = true;
      }

      items.push({
        ...item,

        available: true,

        artworkReady,

        selectedOptions:
          result.selectedOptions,

        pricingRuleId:
          result.pricingRuleId,

        pricing: result.pricing,
      });

    } catch (error) {
      if (
        ![400, 404, 409].includes(
          error.statusCode
        )
      ) {
        throw error;
      }

      items.push({
        ...item,

        available: false,

        artworkReady: false,

        pricing: null,

        unavailableReason: error.message,
      });
    }
  }

  const availableItems = items.filter(
    item => item.available
  );

  const canCheckout =
    items.length > 0 &&
    items.every(
      item =>
        item.available &&
        item.artworkReady
    );

  return {
    cartId: cart.id,

    items,

    summary: calculateCartSummary(
      availableItems
    ),

    canCheckout,

    unavailableItemCount:
      items.length - availableItems.length,

    calculatedAt: new Date().toISOString(),
  };
};

// ==========================================
// ADD PRODUCT TO CART
// ==========================================

export const addProductToCart = async (
  userId,
  input
) => {
  const pricingResult =
    await calculateProductPrice({
      productId: input.productId,
      materialId: input.materialId,
      widthMm: input.widthMm,
      heightMm: input.heightMm,
      quantity: input.quantity,
      options: input.options,
    });

  if (input.designVersionId) {
    await verifyDesignVersion({
      userId,

      designVersionId:
        input.designVersionId,

      productId: input.productId,

      widthMm: input.widthMm,

      heightMm: input.heightMm,
    });
  }

  const cart = await getOrCreateCart(userId);

  if (
    pricingResult.pricing.currency !==
    cart.currency
  ) {
    throw new ApiError(
      400,
      "Product currency does not match cart"
    );
  }

  const existingItems = await getCartItems(
    cart.id
  );

  if (existingItems.length >= 50) {
    throw new ApiError(
      400,
      "Cart cannot contain more than 50 items"
    );
  }

  await insertCartItem({
    cart_id: cart.id,

    product_id: input.productId,

    material_id: input.materialId,

    design_version_id:
      input.designVersionId ?? null,

    quantity: input.quantity,

    width_mm: input.widthMm,

    height_mm: input.heightMm,

    configuration: {
      options: input.options,
    },

    customer_notes:
      input.customerNotes ?? null,
  });

  return retrieveCart(userId);
};

// ==========================================
// UPDATE PRODUCT QUANTITY
// ==========================================

export const editCartItem = async (
  userId,
  itemId,
  input
) => {
  const cart = await getActiveCart(userId);

  if (!cart) {
    throw new ApiError(
      404,
      "Cart not found"
    );
  }

  const item = await getCartItem(
    cart.id,
    itemId
  );

  const quantity =
    input.quantity ?? item.quantity;

  await calculateProductPrice({
    ...toPricingInput(item),
    quantity,
  });

  const updates = {};

  if (input.quantity !== undefined) {
    updates.quantity = input.quantity;
  }

  if (input.customerNotes !== undefined) {
    updates.customer_notes =
      input.customerNotes;
  }

  await updateCartItem(
    cart.id,
    itemId,
    updates
  );

  return retrieveCart(userId);
};

// ==========================================
// DELETE PRODUCT FROM CART
// ==========================================

export const deleteCartItem = async (
  userId,
  itemId
) => {
  const cart = await getActiveCart(userId);

  if (!cart) {
    throw new ApiError(
      404,
      "Cart not found"
    );
  }

  await removeCartItem(
    cart.id,
    itemId
  );

  return retrieveCart(userId);
};

// ==========================================
// CLEAR CUSTOMER CART
// ==========================================

export const clearCustomerCart = async userId => {
  const cart = await getActiveCart(userId);

  if (cart) {
    await removeAllCartItems(cart.id);
  }

  return retrieveCart(userId);
};
