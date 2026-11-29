
import {
  createAuthClient,
  supabaseAdmin,
} from "../config/supabase.js";

import { getProfileById } from "../repositories/user.repository.js";
import ApiError from "../utils/ApiError.js";

const formatSession = (session) => {
  if (!session) {
    return null;
  }

  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresIn: session.expires_in,
    expiresAt: session.expires_at,
    tokenType: session.token_type,
  };
};

export const registerUser = async ({
  fullName,
  email,
  password,
}) => {
  const supabase = createAuthClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,

    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) {
    throw new ApiError(
      error.status === 429 ? 429 : 400,
      "Unable to register. Check your details or try again later."
    );
  }

  if (!data.session) {
    return {
      requiresEmailConfirmation: true,
      user: null,
      session: null,
    };
  }

  const profile = await getProfileById(data.user.id);

  return {
    requiresEmailConfirmation: false,

    user: {
      ...profile,
      email: data.user.email,
    },

    session: formatSession(data.session),
  };
};

export const loginUser = async ({
  email,
  password,
}) => {
  const supabase = createAuthClient();

  const { data, error } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (error || !data.user || !data.session) {
    throw new ApiError(
      error?.status === 429 ? 429 : 401,
      "Invalid credentials or email not confirmed"
    );
  }

  const profile = await getProfileById(data.user.id);

  return {
    user: {
      ...profile,
      email: data.user.email,
    },

    session: formatSession(data.session),
  };
};

export const refreshUserSession = async (
  refreshToken
) => {
  const supabase = createAuthClient();

  const { data, error } =
    await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

  if (error || !data.session || !data.user) {
    throw new ApiError(
      401,
      "Invalid or expired refresh token"
    );
  }

  const profile = await getProfileById(data.user.id);

  return {
    user: {
      ...profile,
      email: data.user.email,
    },

    session: formatSession(data.session),
  };
};

export const logoutUser = async (accessToken) => {
  const { error } =
    await supabaseAdmin.auth.admin.signOut(
      accessToken,
      "local"
    );

  if (error) {
    throw new ApiError(
      400,
      "Unable to terminate session"
    );
  }

  return true;
};
