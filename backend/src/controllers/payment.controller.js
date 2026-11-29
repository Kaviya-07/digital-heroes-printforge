
import {
  createCheckoutSession,
  retrievePaymentStatus,
  processStripeWebhook,
} from "../services/payment.service.js";

import {
  orderIdSchema,
} from "../validators/checkout.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const getOrderId = req => {
  const result = orderIdSchema.safeParse(
    req.params.orderId
  );

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid order ID"
    );
  }

  return result.data;
};

export const createCheckout = asyncHandler(
  async (req, res) => {
    const data = await createCheckoutSession(
      req.user.id,
      getOrderId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Checkout session created"
      )
    );
  }
);

export const getPaymentStatus = asyncHandler(
  async (req, res) => {
    const data = await retrievePaymentStatus(
      req.user.id,
      getOrderId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Payment status retrieved"
      )
    );
  }
);

export const stripeWebhook = asyncHandler(
  async (req, res) => {
    const signature =
      req.headers["stripe-signature"];

    if (!signature) {
      throw new ApiError(
        400,
        "Missing Stripe signature"
      );
    }

    const result = await processStripeWebhook(
      req.body,
      signature
    );

    return res.status(200).json(result);
  }
);
