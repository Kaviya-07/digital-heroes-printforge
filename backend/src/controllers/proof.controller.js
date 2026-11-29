
import {
  beginArtwork,
  publishProof,
  listProofVersions,
  retrieveProofPreview,
  reviewArtworkProof,
} from "../services/proof.service.js";

import {
  proofIdSchema,
} from "../validators/proof.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const getId = value => {

  const result =
    proofIdSchema.safeParse(value);

  if (!result.success) {

    throw new ApiError(
      400,
      "Invalid resource ID"
    );

  }

  return result.data;

};

// START ARTWORK

export const startArtworkPreparation =
  asyncHandler(async (req, res) => {

    const data = await beginArtwork(
      req.user.id,
      getId(req.params.orderId)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Artwork preparation started"
      )
    );

  });

// PUBLISH PROOF

export const createProof =
  asyncHandler(async (req, res) => {

    const data = await publishProof(
      req.user.id,
      getId(req.params.orderItemId),
      req.validatedBody,
      req.file
    );

    return res.status(201).json(
      new ApiResponse(
        201,
        data,
        "Proof published successfully"
      )
    );

  });

// LIST PROOF VERSIONS

export const listProofs =
  asyncHandler(async (req, res) => {

    const data = await listProofVersions(
      req.user,
      getId(req.params.orderItemId)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Proof history retrieved"
      )
    );

  });

// GET PROOF PREVIEW

export const getProofPreview =
  asyncHandler(async (req, res) => {

    const data = await retrieveProofPreview(
      req.user,
      getId(req.params.proofId)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Proof preview generated"
      )
    );

  });

// SUBMIT REVIEW

export const submitReview =
  asyncHandler(async (req, res) => {

    const data = await reviewArtworkProof(
      req.user,
      getId(req.params.proofId),
      req.validatedBody
    );

    return res.status(201).json(
      new ApiResponse(
        201,
        data,
        req.validatedBody.decision === "approved"
          ? "Proof approved successfully"
          : "Change request submitted"
      )
    );

  });
