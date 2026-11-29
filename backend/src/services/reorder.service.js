
import {
  getOwnedOrder,
} from "../repositories/order.repository.js";

import {
  addProductToCart,
  retrieveCart,
} from "./cart.service.js";

import ApiError from "../utils/ApiError.js";

export const reorderCustomerOrder = async (
  userId,
  orderId
) => {
  const order = await getOwnedOrder(
    userId,
    orderId
  );

  if (
    order.status !== "completed" ||
    order.payment_status !== "paid"
  ) {
    throw new ApiError(
      409,
      "Only completed paid orders can be reordered"
    );
  }

  const addedItems = [];
  const skippedItems = [];

  for (const item of order.order_items) {
    try {
      if (!item.configuration?.materialId) {
        throw new ApiError(
          400,
          "Original material is unavailable"
        );
      }

      await addProductToCart(
        userId,
        {
          productId: item.product_id,

          materialId:
            item.configuration.materialId,

          designVersionId:
            item.design_version_id,

          widthMm:
            Number(item.width_mm),

          heightMm:
            Number(item.height_mm),

          quantity:
            Number(item.quantity),

          options:
            item.configuration.options ?? [],

          customerNotes:
            item.customer_notes ?? "",
        }
      );

      addedItems.push({
        orderItemId: item.id,
        productName: item.product_name,
      });

    } catch (error) {
      if (
        ![400, 404, 409].includes(
          error.statusCode
        )
      ) {
        throw error;
      }

      skippedItems.push({
        orderItemId: item.id,
        productName: item.product_name,
        reason: error.message,
      });
    }
  }

  const cart = await retrieveCart(userId);

  return {
    originalOrderId: order.id,
    originalOrderNumber:
      order.order_number,
    addedItems,
    skippedItems,
    cart,
  };
};
