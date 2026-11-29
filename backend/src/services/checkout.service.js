
import {
  retrieveCart,
} from "./cart.service.js";

import {
  insertQuote,
  getCustomerQuotes,
  getOwnedQuote,
  insertOrder,
  getCustomerOrders,
  getOwnedOrder,
  getOrderTracking,
} from "../repositories/order.repository.js";

import ApiError from "../utils/ApiError.js";

// ==========================================
// QUOTATION DISPLAY STATUS
// ==========================================

const formatQuote = quote => {
  const expired =
    new Date(quote.valid_until).getTime()
      <= Date.now();

  return {
    ...quote,

    isExpired: expired,

    canConvertToOrder:
      !expired &&
      ["issued", "accepted"].includes(
        quote.status
      ),

    displayStatus:
      expired &&
      ["issued", "accepted"].includes(
        quote.status
      )
        ? "expired"
        : quote.status,
  };
};

// ==========================================
// GENERATE QUOTATION
// ==========================================

export const createCustomerQuote = async (
  userId,
  input
) => {
  // Recalculate all cart prices on the server.

  const cart = await retrieveCart(userId);

  if (
    !cart.cartId ||
    cart.items.length === 0
  ) {
    throw new ApiError(
      400,
      "Your cart is empty"
    );
  }

  if (!cart.canCheckout) {
    throw new ApiError(
      400,
      "Complete all product configurations and attach valid artwork"
    );
  }

  // Only backend-calculated prices are sent
  // to the database function.

  const items = cart.items.map(item => ({
    cartItemId: item.id,

    cartItemUpdatedAt: item.updated_at,

    pricingRuleId: item.pricingRuleId,

    productName: item.products.name,

    materialName: item.materials.name,

    selectedOptions:
      item.selectedOptions,

    pricing: item.pricing,
  }));

  const quote = await insertQuote({
    p_user_id: userId,

    p_cart_id: cart.cartId,

    p_items: items,

    p_customer_notes:
      input.customerNotes ?? null,
  });

  const result = await getOwnedQuote(
    userId,
    quote.id
  );

  return formatQuote(result);
};

// ==========================================
// LIST QUOTATIONS
// ==========================================

export const listCustomerQuotes = async userId => {
  const quotes = await getCustomerQuotes(
    userId
  );

  return quotes.map(formatQuote);
};

// ==========================================
// RETRIEVE QUOTATION
// ==========================================

export const retrieveCustomerQuote = async (
  userId,
  quoteId
) => {
  const quote = await getOwnedQuote(
    userId,
    quoteId
  );

  return formatQuote(quote);
};

// ==========================================
// PLACE ORDER
// ==========================================

export const placeCustomerOrder = async (
  userId,
  input
) => {
  const quote = await getOwnedQuote(
    userId,
    input.quoteId
  );

  // Allow converted quotations to reach the
  // database's duplicate-request protection.

  if (quote.status !== "converted") {
    if (
      !["issued", "accepted"].includes(
        quote.status
      )
    ) {
      throw new ApiError(
        409,
        "Quotation is not available"
      );
    }

    if (
      new Date(quote.valid_until).getTime()
        <= Date.now()
    ) {
      throw new ApiError(
        409,
        "Quotation has expired. Generate a new quotation."
      );
    }
  }

  const shippingAddress =
    input.sameAsBilling
      ? input.billingAddress
      : input.shippingAddress;

  const order = await insertOrder({
    p_user_id: userId,

    p_quote_id: input.quoteId,

    p_billing_address:
      input.billingAddress,

    p_shipping_address:
      shippingAddress,

    p_customer_notes:
      input.customerNotes ?? null,
  });

  return getOwnedOrder(
    userId,
    order.id
  );
};

// ==========================================
// ORDER HISTORY
// ==========================================

export const listCustomerOrders = async (
  userId,
  filters
) => {
  return getCustomerOrders(
    userId,
    filters
  );
};

// ==========================================
// ORDER DETAILS
// ==========================================

export const retrieveCustomerOrder = async (
  userId,
  orderId
) => {
  return getOwnedOrder(
    userId,
    orderId
  );
};

// ==========================================
// ORDER TRACKING
// ==========================================

export const retrieveOrderTracking = async (
  userId,
  orderId
) => {
  return getOrderTracking(
    userId,
    orderId
  );
};
