import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";

import {
  adminOrderIdSchema,
  adminOrderQuerySchema,
} from "../validators/adminOrder.validator.js";

import {
  retrieveAdminOrders,
  retrieveAdminOrder,
  changeAdminOrderStatus,
  changeAdminOrderNotes,
} from "../services/adminOrder.service.js";

function getOrderId(req) {
  const result = adminOrderIdSchema.safeParse(
    req.params.orderId
  );

  if (!result.success) {
    throw new ApiError(400, "Invalid order ID.");
  }

  return result.data;
}

export const listAdminOrders = asyncHandler(
  async (req, res) => {
    const result =
      adminOrderQuerySchema.safeParse(req.query);

    if (!result.success) {
      throw new ApiError(
        400,
        "Invalid order filters.",
        result.error.issues
      );
    }

    const orders =
      await retrieveAdminOrders(result.data);

    return res.status(200).json(
      new ApiResponse(
        200,
        orders,
        "Orders retrieved successfully."
      )
    );
  }
);

export const getAdminOrder = asyncHandler(
  async (req, res) => {
    const order = await retrieveAdminOrder(
      getOrderId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        order,
        "Order retrieved successfully."
      )
    );
  }
);

export const updateAdminOrderStatus = asyncHandler(
  async (req, res) => {
    const order = await changeAdminOrderStatus(
      req.user.id,
      getOrderId(req),
      req.validatedBody
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        order,
        "Order status updated successfully."
      )
    );
  }
);

export const updateAdminOrderNotes = asyncHandler(
  async (req, res) => {
    const order = await changeAdminOrderNotes(
      req.user.id,
      getOrderId(req),
      req.validatedBody.notes
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        order,
        "Internal notes saved successfully."
      )
    );
  }
);