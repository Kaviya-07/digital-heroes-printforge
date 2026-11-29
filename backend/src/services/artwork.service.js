import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";

import { supabaseAdmin } from "../config/supabase.js";

import {
  uploadPrivateFile,
  createSignedUrl,
  removePrivateFile,
} from "./storage.service.js";

import ApiError from "../utils/ApiError.js";

const BUCKET = "customer-artwork";

const inspectArtwork = async file => {
  const extension = path
    .extname(file.originalname)
    .toLowerCase()
    .replace(".", "");

  const detected = await fileTypeFromBuffer(
    file.buffer
  );

  const metadata = {};

  let mimeType;
  let validationStatus = "pending";

  // RASTER IMAGES

  if (["png", "jpg", "jpeg"].includes(extension)) {
    const expectedMime = extension === "png"
      ? "image/png"
      : "image/jpeg";

    if (detected?.mime !== expectedMime) {
      throw new ApiError(
        400,
        "Image content does not match its extension"
      );
    }

    try {
      const { default: sharp } = await import("sharp");
      const image = sharp(file.buffer, {
        limitInputPixels: 40000000,
      });

      const info = await image.metadata();

      if (!info.width || !info.height) {
        throw new Error("Invalid image dimensions");
      }

      metadata.width = info.width;
      metadata.height = info.height;
      metadata.dpi = info.density ?? null;

      // Decode image to detect corrupted content.
      await image.stats();

      mimeType = expectedMime;
      validationStatus = "valid";

    } catch {
      throw new ApiError(
        400,
        "Invalid or oversized image"
      );
    }
  }

  // PDF DOCUMENTS

  else if (extension === "pdf") {
    if (detected?.mime !== "application/pdf") {
      throw new ApiError(
        400,
        "Invalid PDF file"
      );
    }

    mimeType = "application/pdf";
  }

  // SVG DOCUMENTS

  else if (extension === "svg") {
    const content = file.buffer.toString("utf8");

    if (
      !/<svg[\s>]/i.test(content) ||
      /<!DOCTYPE|<!ENTITY/i.test(content)
    ) {
      throw new ApiError(
        400,
        "Invalid SVG artwork"
      );
    }

    // Keep private and unrendered until sanitized.
    mimeType = "image/svg+xml";
  }

  // ADOBE ILLUSTRATOR

  else if (extension === "ai") {
    const header = file.buffer
      .subarray(0, 20)
      .toString("ascii");

    if (detected?.mime === "application/pdf") {
      mimeType = "application/pdf";
    } else if (header.startsWith("%!PS")) {
      mimeType = "application/postscript";
    } else {
      throw new ApiError(
        400,
        "Unsupported Illustrator file"
      );
    }
  }

  else {
    throw new ApiError(
      400,
      "Unsupported artwork format"
    );
  }

  return {
    extension,
    mimeType,
    validationStatus,
    metadata,
  };
};

// UPLOAD ARTWORK

export const saveArtwork = async (
  userId,
  file
) => {
  if (!file) {
    throw new ApiError(
      400,
      "Artwork file is required"
    );
  }

  const info = await inspectArtwork(file);

  const uploadId = randomUUID();

  const storagePath =
    `${userId}/${uploadId}/artwork.${info.extension}`;

  await uploadPrivateFile({
    bucket: BUCKET,
    path: storagePath,
    buffer: file.buffer,
    contentType: info.mimeType,
  });

  const { data, error } = await supabaseAdmin
    .from("artwork_uploads")
    .insert({
      id: uploadId,
      user_id: userId,
      original_file_name: file.originalname,
      file_extension: info.extension,
      mime_type: info.mimeType,
      file_size_bytes: file.size,
      storage_bucket: BUCKET,
      storage_path: storagePath,
      width_px: info.metadata.width ?? null,
      height_px: info.metadata.height ?? null,
      detected_dpi: info.metadata.dpi ?? null,
      validation_status: info.validationStatus,
      metadata: info.metadata,
    })
    .select()
    .single();

  if (error) {
    try {
      await removePrivateFile(
        BUCKET,
        storagePath
      );
    } catch {
      console.error(
        "Artwork cleanup failed",
        uploadId
      );
    }

    throw new ApiError(
      500,
      "Unable to save artwork information"
    );
  }

  return data;
};

// LIST CUSTOMER ARTWORK

export const listArtwork = async userId => {
  const { data, error } = await supabaseAdmin
    .from("artwork_uploads")
    .select(`
      id,
      original_file_name,
      file_extension,
      file_size_bytes,
      width_px,
      height_px,
      detected_dpi,
      validation_status,
      created_at
    `)
    .eq("user_id", userId)
    .order("created_at", {
      ascending: false,
    })
    .limit(100);

  if (error) {
    throw new ApiError(
      500,
      "Unable to retrieve artwork"
    );
  }

  return data;
};

// GENERATE CUSTOMER DOWNLOAD URL

export const getArtworkDownload = async (
  userId,
  artworkId
) => {
  const { data, error } = await supabaseAdmin
    .from("artwork_uploads")
    .select("*")
    .eq("id", artworkId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new ApiError(
      500,
      "Unable to retrieve artwork"
    );
  }

  if (!data) {
    throw new ApiError(
      404,
      "Artwork not found"
    );
  }

  if (data.storage_bucket !== BUCKET) {
    throw new ApiError(
      403,
      "Artwork access denied"
    );
  }

  const url = await createSignedUrl(
    BUCKET,
    data.storage_path,
    300
  );

  return {
    artworkId: data.id,
    fileName: data.original_file_name,
    downloadUrl: url,
    expiresIn: 300,
  };
};
