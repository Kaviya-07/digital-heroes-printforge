import { Router } from "express";

import {
  createDesign,
  listDesigns,
  getDesign,
  updateDesign,
  createVersion,
  deleteDesign,
} from "../controllers/design.controller.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import validate from "../middleware/validate.middleware.js";

import {
  createDesignSchema,
  updateDesignSchema,
  createVersionSchema,
} from "../validators/design.validator.js";

const router = Router();

router.use(authenticate);

router.get("/", listDesigns);

router.post(
  "/",
  validate(createDesignSchema),
  createDesign
);

router.get("/:id", getDesign);

router.patch(
  "/:id",
  validate(updateDesignSchema),
  updateDesign
);

router.post(
  "/:id/versions",
  validate(createVersionSchema),
  createVersion
);

router.delete("/:id", deleteDesign);

export default router;