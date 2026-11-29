import { Router } from "express";
import multer from "multer";

import { authenticate } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import {
  createCSVJob,
  getCSVJob,
  getPlaceholders,
  listCSVJobs,
  listCSVRows,
} from "../controllers/variableData.controller.js";
import { csvUploadSchema } from "../validators/variableData.validator.js";
import ApiError from "../utils/ApiError.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 1 },
  fileFilter: (req, file, callback) => {
    if (!file.originalname.toLowerCase().endsWith(".csv")) {
      return callback(new ApiError(400, "Only CSV files are allowed"));
    }
    callback(null, true);
  },
});

const uploadCSV = (req, res, next) => {
  upload.single("file")(req, res, error => {
    if (error instanceof multer.MulterError) {
      return next(new ApiError(
        400,
        error.code === "LIMIT_FILE_SIZE"
          ? "CSV file must not exceed 10 MB"
          : "Invalid CSV upload"
      ));
    }
    if (error) return next(error);
    next();
  });
};

router.use(authenticate);
router.get("/order-items/:orderItemId/placeholders", getPlaceholders);
router.post(
  "/order-items/:orderItemId/jobs",
  uploadCSV,
  validate(csvUploadSchema),
  createCSVJob
);
router.get("/order-items/:orderItemId/jobs", listCSVJobs);
router.get("/jobs/:jobId", getCSVJob);
router.get("/jobs/:jobId/rows", listCSVRows);

export default router;
