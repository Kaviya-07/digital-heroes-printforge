import { supabaseAdmin } from "../config/supabase.js";
import ApiError from "../utils/ApiError.js";

export const uploadPrivateFile = async ({
  bucket,
  path,
  buffer,
  contentType,
}) => {
  const { data, error } = await supabaseAdmin
    .storage
    .from(bucket)
    .upload(path, buffer, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw new ApiError(
      500,
      "Unable to upload file"
    );
  }

  return data;
};

export const createSignedUrl = async (
  bucket,
  path,
  expiresIn = 300,
  download = true
) => {
  const { data, error } = await supabaseAdmin
    .storage
    .from(bucket)
    .createSignedUrl(
      path,
      expiresIn,
      { download }
    );

  if (error) {
    throw new ApiError(
      500,
      "Unable to generate download URL"
    );
  }

  return data.signedUrl;
};

export const removePrivateFile = async (
  bucket,
  path
) => {
  const { error } = await supabaseAdmin
    .storage
    .from(bucket)
    .remove([path]);

  if (error) {
    throw new ApiError(
      500,
      "Unable to remove file"
    );
  }
};
