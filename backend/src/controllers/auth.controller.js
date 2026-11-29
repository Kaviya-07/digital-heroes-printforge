
import {
  registerUser,
  loginUser,
  refreshUserSession,
  logoutUser,
} from "../services/auth.service.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const register = asyncHandler(
  async (req, res) => {
    const data = await registerUser(req.validatedBody);

    const message = data.requiresEmailConfirmation
      ? "Check your email for confirmation instructions"
      : "Registration successful";

    return res
      .status(201)
      .json(new ApiResponse(201, data, message));
  }
);

export const login = asyncHandler(
  async (req, res) => {
    const data = await loginUser(req.validatedBody);

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Login successful"
      )
    );
  }
);

export const refresh = asyncHandler(
  async (req, res) => {
    const data = await refreshUserSession(
      req.validatedBody.refreshToken
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Session refreshed successfully"
      )
    );
  }
);

export const logout = asyncHandler(
  async (req, res) => {
    await logoutUser(req.accessToken);

    return res.status(200).json(
      new ApiResponse(
        200,
        null,
        "Logout successful"
      )
    );
  }
);

export const getCurrentUser = asyncHandler(
  async (req, res) => {
    const data = {
      ...req.user.profile,
      email: req.user.email,
    };

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Current user retrieved successfully"
      )
    );
  }
);
