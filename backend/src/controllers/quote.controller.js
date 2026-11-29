
import {
  createCustomerQuote,
  listCustomerQuotes,
  retrieveCustomerQuote,
} from "../services/checkout.service.js";

import {
  orderIdSchema,
} from "../validators/checkout.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const createQuote = asyncHandler(
  async (req, res) => {
    const data = await createCustomerQuote(
      req.user.id,
      req.validatedBody
    );

    return res.status(201).json(
      new ApiResponse(
        201,
        data,
        "Quotation generated successfully"
      )
    );
  }
);

export const listQuotes = asyncHandler(
  async (req, res) => {
    const data = await listCustomerQuotes(
      req.user.id
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Quotations retrieved successfully"
      )
    );
  }
);

export const getQuote = asyncHandler(
  async (req, res) => {
    const result = orderIdSchema.safeParse(
      req.params.id
    );

    if (!result.success) {
      throw new ApiError(
        400,
        "Invalid quotation ID"
      );
    }

    const data = await retrieveCustomerQuote(
      req.user.id,
      result.data
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Quotation retrieved successfully"
      )
    );
  }
);
