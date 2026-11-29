import multer from "multer";
import ApiError from "../utils/ApiError.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 12 },
  fileFilter: (req, file, callback) => {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.mimetype)) {
      return callback(new ApiError(400, "Only PNG, JPG and WebP images are supported."));
    }
    callback(null, true);
  },
});

export const galleryUpload = (req, res, next) => {
  upload.single("image")(req, res, error => {
    if (error instanceof multer.MulterError) {
      return next(new ApiError(400, error.code === "LIMIT_FILE_SIZE" ? "Image must be 10 MB or smaller." : "Invalid image upload."));
    }
    next(error);
  });
};
