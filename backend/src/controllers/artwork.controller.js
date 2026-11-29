import {
  saveArtwork,
  listArtwork,
  getArtworkDownload,
} from "../services/artwork.service.js";

import {
  uuidSchema,
} from "../validators/design.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const upload = asyncHandler(
  async (req, res) => {
    const data = await saveArtwork(
      req.user.id,
      req.file
    );

    return res.status(201).json(
      new ApiResponse(
        201,
        data,
        "Artwork uploaded successfully"
      )
    );
  }
);

export const list = asyncHandler(
  async (req, res) => {
    const data = await listArtwork(
      req.user.id
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Artwork retrieved successfully"
      )
    );
  }
);

export const download = asyncHandler(
  async (req, res) => {
    const result = uuidSchema.safeParse(
      req.params.id
    );

    if (!result.success) {
      throw new ApiError(
        400,
        "Invalid artwork ID"
      );
    }

    const data = await getArtworkDownload(
      req.user.id,
      result.data
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Download URL generated successfully"
      )
    );
  }
);