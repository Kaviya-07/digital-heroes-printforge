import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";

import {
  listCatalogue,
  createCatalogue,
  updateCatalogue,
} from "../services/adminCatalogue.service.js";

import {
  catalogueIdSchema,
} from "../validators/adminCatalogue.validator.js";

export function createCatalogueController(table) {
  return {
    list: asyncHandler(async (req, res) => {
      const data = await listCatalogue(table);

      res.status(200).json(
        new ApiResponse(200, data)
      );
    }),

    create: asyncHandler(async (req, res) => {
      const data = await createCatalogue(
        table,
        req.validatedBody
      );

      res.status(201).json(
        new ApiResponse(
          201,
          data,
          "Record created successfully."
        )
      );
    }),

    update: asyncHandler(async (req, res) => {
      const result = catalogueIdSchema.safeParse(
        req.params.id
      );

      if (!result.success) {
        throw new ApiError(400, "Invalid record ID.");
      }

      const data = await updateCatalogue(
        table,
        result.data,
        req.validatedBody
      );

      res.status(200).json(
        new ApiResponse(
          200,
          data,
          "Record updated successfully."
        )
      );
    }),
  };
}