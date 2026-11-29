import * as service from "../services/adminProof.service.js";
import { adminProofIdSchema, adminProofQuerySchema } from "../validators/adminProof.validator.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const validId = value => {
  const parsed = adminProofIdSchema.safeParse(value);
  if (!parsed.success) throw new ApiError(400, "Invalid resource ID.");
  return parsed.data;
};
const response = (res, data, message) => res.status(200).json(new ApiResponse(200, data, message));

export const getAdminProofSummary = asyncHandler(async (req, res) => response(res, await service.getProofQueueSummary(), "Artwork queue summary retrieved."));
export const listAdminProofs = asyncHandler(async (req, res) => {
  const parsed = adminProofQuerySchema.safeParse(req.query);
  if (!parsed.success) throw new ApiError(400, "Invalid artwork filters.", parsed.error.issues.map(issue => ({ field: issue.path.join("."), message: issue.message })));
  response(res, await service.getProofQueue(parsed.data), "Artwork queue retrieved.");
});
export const getAdminProofItem = asyncHandler(async (req, res) => response(res, await service.getAdminProofItem(validId(req.params.orderItemId)), "Artwork details retrieved."));
export const getAdminProofAssets = asyncHandler(async (req, res) => response(res, await service.getAdminProofAssets(validId(req.params.orderItemId)), "Artwork assets retrieved."));
export const downloadAdminProofAsset = asyncHandler(async (req, res) => response(res, await service.getOriginalAssetDownload(validId(req.params.assetId)), "Artwork download link generated."));
