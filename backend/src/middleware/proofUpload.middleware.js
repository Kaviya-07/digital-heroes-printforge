
import multer from "multer";
import ApiError from "../utils/ApiError.js";

const allowedMimeTypes = [
  "image/png",
  "image/jpeg",
];

const upload = multer({

  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 2,
    fieldSize: 10000,
    parts: 3,
  },

  fileFilter: (req, file, cb) => {

    if (!allowedMimeTypes.includes(file.mimetype)) {
      return cb(
        new ApiError(
          400,
          "Only PNG and JPEG proof images are allowed"
        )
      );
    }

    cb(null, true);
  },

});

export const uploadProof = (
  req,
  res,
  next
) => {

  upload.single("proof")(
    req,
    res,
    error => {

      if (error instanceof multer.MulterError) {

        return next(
          new ApiError(
            400,
            error.code === "LIMIT_FILE_SIZE"
              ? "Proof file must not exceed 10 MB"
              : "Invalid proof upload"
          )
        );

      }

      if (error) {
        return next(error);
      }

      if (!req.file) {
        return next(
          new ApiError(
            400,
            "Proof file is required"
          )
        );
      }

      next();

    }
  );

};
