
import { createAuthClient } from "../config/supabase.js";
import { getProfileById } from "../repositories/user.repository.js";

import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(
  async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new ApiError(
        401,
        "Authentication required"
      );
    }

    const parts = authHeader.trim().split(/\s+/);

    if (
      parts.length !== 2 ||
      parts[0].toLowerCase() !== "bearer" ||
      !parts[1]
    ) {
      throw new ApiError(
        401,
        "Invalid authorization header"
      );
    }

    const token = parts[1];

    const supabase = createAuthClient();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      throw new ApiError(
        401,
        "Invalid or expired access token"
      );
    }

    const profile = await getProfileById(user.id);

    req.user = {
      id: user.id,
      email: user.email,
      role: profile.role,
      profile,
    };

    req.accessToken = token;

    next();
  }
);
