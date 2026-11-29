import multer from "multer";
import path from "node:path";
import ApiError from "../utils/ApiError.js";

const allowedExtensions = [
  ".pdf",
  ".svg",
  ".ai",
  ".png",
  ".jpg",
  ".jpeg",
];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 1,
    fields: 5,
  },

  fileFilter: (req, file, callback) => {
    const extension = path
      .extname(file.originalname)
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      return callback(
        new ApiError(
          400,
          "Unsupported artwork file format"
        )
      );
    }

    callback(null, true);
  },
});

export const uploadArtwork = (req, res, next) => {
  upload.single("file")(req, res, error => {
    if (error instanceof multer.MulterError) {
      return next(
        new ApiError(
          400,
          error.code === "LIMIT_FILE_SIZE"
            ? "File size must not exceed 20 MB"
            : "Invalid file upload"
        )
      );
    }

    if (error) {
      return next(error);
    }

    next();
  });
};