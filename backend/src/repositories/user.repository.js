
import { supabaseAdmin } from "../config/supabase.js";
import ApiError from "../utils/ApiError.js";

const PROFILE_FIELDS = `
  id,
  full_name,
  phone,
  company_name,
  role,
  created_at,
  updated_at
`;

export const getProfileById = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select(PROFILE_FIELDS)
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, "Unable to retrieve profile");
  }

  if (!data) {
    throw new ApiError(404, "User profile not found");
  }

  return data;
};

export const updateProfileById = async (
  userId,
  updates
) => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .update(updates)
    .eq("id", userId)
    .select(PROFILE_FIELDS)
    .single();

  if (error) {
    throw new ApiError(500, "Unable to update profile");
  }

  return data;
};
