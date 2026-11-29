
import {

  retrievePlaceholderConfig,
  uploadVariableData,
  listVariableJobs,
  retrieveVariableJob,
  retrieveVariableRows,

} from "../services/variableData.service.js";

import {

  resourceIdSchema,
  rowQuerySchema,

} from "../validators/variableData.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const getId = value => {

  const result =
    resourceIdSchema.safeParse(value);

  if (!result.success) {

    throw new ApiError(
      400,
      "Invalid resource ID"
    );

  }

  return result.data;

};

// GET PLACEHOLDERS

export const getPlaceholders =
  asyncHandler(async (req, res) => {

    const data =
      await retrievePlaceholderConfig(
        req.user,
        getId(req.params.orderItemId)
      );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Placeholders retrieved"
      )
    );

  });

// UPLOAD CSV

export const createCSVJob =
  asyncHandler(async (req, res) => {

    const data = await uploadVariableData(

      req.user,

      getId(req.params.orderItemId),

      req.validatedBody,

      req.file

    );

    return res.status(201).json(
      new ApiResponse(
        201,
        data,
        data.status === "validated"
          ? "CSV validated successfully"
          : "CSV uploaded with validation errors"
      )
    );

  });

// LIST JOBS

export const listCSVJobs =
  asyncHandler(async (req, res) => {

    const data = await listVariableJobs(
      req.user,
      getId(req.params.orderItemId)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "CSV jobs retrieved"
      )
    );

  });

// GET JOB

export const getCSVJob =
  asyncHandler(async (req, res) => {

    const data = await retrieveVariableJob(
      req.user,
      getId(req.params.jobId)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "CSV job retrieved"
      )
    );

  });

// GET ROWS

export const listCSVRows =
  asyncHandler(async (req, res) => {

    const result =
      rowQuerySchema.safeParse(req.query);

    if (!result.success) {

      throw new ApiError(
        400,
        "Invalid pagination or filter"
      );

    }

    const data = await retrieveVariableRows(

      req.user,

      getId(req.params.jobId),

      result.data

    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "CSV records retrieved"
      )
    );

  });
