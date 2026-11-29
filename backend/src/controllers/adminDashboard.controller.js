import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

import {
  retrieveAdminDashboard,
} from "../services/adminDashboard.service.js";

export const getAdminDashboard = asyncHandler(
  async (req, res) => {
    const dashboard =
      await retrieveAdminDashboard();

    return res.status(200).json(
      new ApiResponse(
        200,
        dashboard,
        "Dashboard retrieved successfully."
      )
    );
  }
);