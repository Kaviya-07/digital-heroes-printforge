
import { Router } from "express";

import {
  startArtworkPreparation,
  createProof,
  listProofs,
  getProofPreview,
  submitReview,
} from "../controllers/proof.controller.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  authorize,
} from "../middleware/role.middleware.js";

import {
  uploadProof,
} from "../middleware/proofUpload.middleware.js";

import validate from "../middleware/validate.middleware.js";

import {
  publishProofSchema,
  reviewProofSchema,
} from "../validators/proof.validator.js";

const router = Router();

router.use(authenticate);

// ADMIN: START ARTWORK

router.post(
  "/orders/:orderId/start-artwork",
  authorize("admin"),
  startArtworkPreparation
);

// ADMIN: PUBLISH PROOF

router.post(
  "/items/:orderItemId",
  authorize("admin"),
  uploadProof,
  validate(publishProofSchema),
  createProof
);

// CUSTOMER / ADMIN: PROOF HISTORY

router.get(
  "/items/:orderItemId",
  listProofs
);

// CUSTOMER / ADMIN: PREVIEW

router.get(
  "/:proofId/preview",
  getProofPreview
);

// CUSTOMER: APPROVE OR REQUEST CHANGES

router.post(
  "/:proofId/review",
  authorize("customer"),
  validate(reviewProofSchema),
  submitReview
);

export default router;
