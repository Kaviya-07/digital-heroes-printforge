import {
  getTemplates,
  getTemplateById,
} from "../repositories/design.repository.js";

import {
  uuidSchema,
} from "../validators/design.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const listTemplates = asyncHandler(
  async (req, res) => {
    const productId = req.query.productId;

    if (
      productId !== undefined &&
      !uuidSchema.safeParse(productId).success
    ) {
      throw new ApiError(
        400,
        "Invalid product ID"
      );
    }

    const data = await getTemplates(productId);

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Templates retrieved successfully"
      )
    );
  }
);

export const retrieveTemplate = asyncHandler(
  async (req, res) => {
    const result = uuidSchema.safeParse(
      req.params.id
    );

    if (!result.success) {
      throw new ApiError(
        400,
        "Invalid template ID"
      );
    }

    const template = await getTemplateById(
      result.data
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        template,
        "Template retrieved successfully"
      )
    );
  }
);