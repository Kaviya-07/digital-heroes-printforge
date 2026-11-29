import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  upload,
  list,
  download,
} from "../controllers/artwork.controller.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  uploadArtwork,
} from "../middleware/upload.middleware.js";

const router = Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many artwork uploads",
  },
});

router.use(authenticate);

router.get("/", list);

router.post(
  "/upload",
  uploadLimiter,
  uploadArtwork,
  upload
);

router.get("/:id/download", download);

export default router;