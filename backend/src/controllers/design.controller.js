import {
  createCustomerDesign,
  listCustomerDesigns,
  retrieveCustomerDesign,
  editCustomerDesign,
  saveDesignVersion,
  archiveCustomerDesign,
} from "../services/design.service.js";

import {
  uuidSchema,
} from "../validators/design.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const getDesignId = req => {
  const result = uuidSchema.safeParse(
    req.params.id
  );

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid design ID"
    );
  }

  return result.data;
};

export const createDesign = asyncHandler(
  async (req, res) => {
    const data = await createCustomerDesign(
      req.user.id,
      req.validatedBody
    );

    return res.status(201).json(
      new ApiResponse(
        201,
        data,
        "Design created successfully"
      )
    );
  }
);

export const listDesigns = asyncHandler(
  async (req, res) => {
    const data = await listCustomerDesigns(
      req.user.id
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Designs retrieved successfully"
      )
    );
  }
);

export const getDesign = asyncHandler(
  async (req, res) => {
    const data = await retrieveCustomerDesign(
      req.user.id,
      getDesignId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Design retrieved successfully"
      )
    );
  }
);

export const updateDesign = asyncHandler(
  async (req, res) => {
    const data = await editCustomerDesign(
      req.user.id,
      getDesignId(req),
      req.validatedBody
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Design updated successfully"
      )
    );
  }
);

export const createVersion = asyncHandler(
  async (req, res) => {
    const data = await saveDesignVersion(
      req.user.id,
      getDesignId(req),
      req.validatedBody
    );

    return res.status(201).json(
      new ApiResponse(
        201,
        data,
        "Design version saved successfully"
      )
    );
  }
);

export const deleteDesign = asyncHandler(
  async (req, res) => {
    await archiveCustomerDesign(
      req.user.id,
      getDesignId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        null,
        "Design archived successfully"
      )
    );
  }
);