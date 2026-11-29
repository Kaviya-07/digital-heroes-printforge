
import {
  getProfileById,
  updateProfileById,
} from "../repositories/user.repository.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const getProfile = asyncHandler(
  async (req, res) => {
    const profile = await getProfileById(req.user.id);

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          ...profile,
          email: req.user.email,
        },
        "Profile retrieved successfully"
      )
    );
  }
);

export const updateProfile = asyncHandler(
  async (req, res) => {
    const {
      fullName,
      phone,
      companyName,
    } = req.validatedBody;

    const updates = {};

    if (fullName !== undefined) {
      updates.full_name = fullName;
    }

    if (phone !== undefined) {
      updates.phone = phone;
    }

    if (companyName !== undefined) {
      updates.company_name = companyName;
    }

    const profile = await updateProfileById(
      req.user.id,
      updates
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        profile,
        "Profile updated successfully"
      )
    );
  }
);
