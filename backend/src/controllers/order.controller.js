
import {
  placeCustomerOrder,
  listCustomerOrders,
  retrieveCustomerOrder,
  retrieveOrderTracking,
} from "../services/checkout.service.js";

import {
  orderIdSchema,
  orderQuerySchema,
} from "../validators/checkout.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  reorderCustomerOrder,
} from "../services/reorder.service.js";

const getOrderId = req => {
  const result = orderIdSchema.safeParse(
    req.params.id
  );

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid order ID"
    );
  }

  return result.data;
};

// CREATE ORDER

export const createOrder = asyncHandler(
  async (req, res) => {
    const data = await placeCustomerOrder(
      req.user.id,
      req.validatedBody
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Order is ready for payment"
      )
    );
  }
);

// LIST ORDERS

export const listOrders = asyncHandler(
  async (req, res) => {
    const result = orderQuerySchema.safeParse(
      req.query
    );

    if (!result.success) {
      throw new ApiError(
        400,
        "Invalid order filters",
        result.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message,
        }))
      );
    }

    const data = await listCustomerOrders(
      req.user.id,
      result.data
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Orders retrieved successfully"
      )
    );
  }
);

// GET ORDER DETAILS

export const getOrder = asyncHandler(
  async (req, res) => {
    const data = await retrieveCustomerOrder(
      req.user.id,
      getOrderId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Order retrieved successfully"
      )
    );
  }
);

// GET ORDER TRACKING

export const trackOrder = asyncHandler(
  async (req, res) => {
    const data = await retrieveOrderTracking(
      req.user.id,
      getOrderId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Order tracking retrieved successfully"
      )
    );
  }
);
export const reorderOrder = asyncHandler(
  async (req, res) => {
    const data = await reorderCustomerOrder(
      req.user.id,
      getOrderId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Reorder processed"
      )
    );
  }
);
