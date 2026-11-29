
import multer from "multer";
import path from "node:path";

import ApiError from "../utils/ApiError.js";

const upload = multer({

  storage: multer.memoryStorage(),

  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
    fields: 1,
    fieldSize: 20000,
    parts: 2,
  },

  fileFilter: (req, file, cb) => {

    const extension = path
      .extname(file.originalname)
      .toLowerCase();

    if (extension !== ".csv") {

      return cb(
        new ApiError(
          400,
          "Only CSV files are allowed"
        )
      );

    }

    cb(null, true);

  },

});

export const uploadCSV = (req, res, next) => {

  upload.single("csv")(req, res, error => {

    if (error instanceof multer.MulterError) {

      return next(
        new ApiError(
          400,
          error.code === "LIMIT_FILE_SIZE"
            ? "CSV file must not exceed 2 MB"
            : "Invalid CSV upload"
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
          "CSV file is required"
        )
      );

    }

    next();

  });

};
