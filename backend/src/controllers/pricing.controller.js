
import { calculateProductPrice } from "../services/pricing.service.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const calculatePrice = asyncHandler(
  async (req, res) => {
    const data = await calculateProductPrice(
      req.validatedBody
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Price calculated successfully"
      )
    );
  }
);
