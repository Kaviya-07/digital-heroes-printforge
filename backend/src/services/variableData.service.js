import { randomUUID, createHash } from "node:crypto";
import path from "node:path";
import { supabaseAdmin } from "../config/supabase.js";
import {
  getVariableOrderItem,
  getDesignPlaceholders,
  createVariableJob,
  getVariableJob,
  getItemVariableJobs,
  getVariableRows,
} from "../repositories/variableData.repository.js";
import { fieldMappingSchema } from "../validators/variableData.validator.js";
import { parseCSV } from "../utils/csvParser.js";
import ApiError from "../utils/ApiError.js";

const BUCKET = "variable-data";

const verifyAccess = (user, item) => {
  if (user.role !== "admin" && item.orders.user_id !== user.id) {
    throw new ApiError(404, "Order item not found");
  }
};

const verifyUploadAllowed = item => {
  if (!item.supports_variable_data) {
    throw new ApiError(400, "Product does not support variable data");
  }
  if (!item.design_version_id) {
    throw new ApiError(400, "Artwork design is required");
  }
  if (!["order", "artwork"].includes(item.orders.status)) {
    throw new ApiError(409, "CSV cannot be changed after proof publication");
  }
};

const formatJob = job => ({
  id: job.id,
  orderItemId: job.order_item_id,
  originalFileName: job.original_file_name,
  status: job.status,
  columnHeaders: job.column_headers,
  fieldMapping: job.field_mapping,
  totalRows: job.total_rows,
  validRows: job.valid_rows,
  invalidRows: job.invalid_rows,
  processedRows: job.processed_rows,
  failedRows: job.failed_rows,
  errorMessage: job.error_message,
  validatedAt: job.validated_at,
  createdAt: job.created_at,
});

export const retrievePlaceholderConfig = async (user, orderItemId) => {
  const item = await getVariableOrderItem(orderItemId);
  verifyAccess(user, item);
  const placeholders = item.design_version_id
    ? await getDesignPlaceholders(item.design_version_id)
    : [];
  return {
    orderItemId,
    productName: item.product_name,
    requiredRows: item.quantity,
    supportsVariableData: item.supports_variable_data,
    placeholders: placeholders.map(field => ({
      fieldKey: field.field_key,
      fieldLabel: field.field_label,
      fieldType: field.field_type,
      required: field.is_required,
      maximumLength: field.maximum_length,
      defaultValue: field.default_value,
      autoFit: field.auto_fit,
      minimumFontSize: field.minimum_font_size,
      maximumFontSize: field.maximum_font_size,
    })),
  };
};

const resolveMapping = (mappingInput, headers, placeholders) => {
  let suppliedMapping = {};
  if (mappingInput) {
    try {
      suppliedMapping = JSON.parse(mappingInput);
    } catch {
      throw new ApiError(400, "Invalid field mapping JSON");
    }
  }
  const result = fieldMappingSchema.safeParse(suppliedMapping);
  if (!result.success) throw new ApiError(400, "Invalid field mapping");

  const mapping = Object.create(null);
  const validKeys = new Set(placeholders.map(field => field.field_key));
  for (const key of Object.keys(result.data)) {
    if (!validKeys.has(key)) throw new ApiError(400, `Unknown placeholder: ${key}`);
  }
  for (const field of placeholders) {
    const key = field.field_key;
    const column = result.data[key] ?? (headers.includes(key) ? key : null);
    if (column && !headers.includes(column)) {
      throw new ApiError(400, `CSV column not found: ${column}`);
    }
    if (field.is_required && !column && !field.default_value) {
      throw new ApiError(400, `Missing mapping for ${key}`);
    }
    if (column) mapping[key] = column;
  }
  return mapping;
};

const validateRow = (row, placeholders, mapping) => {
  const errors = [];
  const mergedData = Object.create(null);
  for (const field of placeholders) {
    const key = field.field_key;
    const column = mapping[key];
    const value = String((column ? row.rowData[column] : "") || field.default_value || "").trim();
    if (field.is_required && !value) errors.push({ field: key, message: "Required value is missing" });
    if (field.maximum_length && Array.from(value).length > field.maximum_length) {
      errors.push({ field: key, message: `Maximum ${field.maximum_length} characters allowed` });
    }
    if (field.field_type === "number" && value && !/^-?\d+(?:\.\d+)?$/.test(value)) {
      errors.push({ field: key, message: "Invalid numeric value" });
    }
    if (field.field_type === "image" && value) {
      errors.push({ field: key, message: "CSV image placeholders are not supported yet" });
    }
    if (field.auto_fit && /[\r\n]/.test(value)) {
      errors.push({ field: key, message: "Multiline text fitting is not supported" });
    }
    mergedData[key] = value;
  }
  return {
    rowNumber: row.rowNumber,
    rowData: row.rowData,
    mergedData,
    validationStatus: errors.length ? "invalid" : "valid",
    validationErrors: errors,
  };
};

export const uploadVariableData = async (user, orderItemId, input, file) => {
  if (!file?.buffer) throw new ApiError(400, "A CSV file is required");
  const item = await getVariableOrderItem(orderItemId);
  verifyAccess(user, item);
  verifyUploadAllowed(item);
  const placeholders = await getDesignPlaceholders(item.design_version_id);
  if (!placeholders.length) throw new ApiError(400, "No variable data placeholders are configured");

  const parsed = parseCSV(file.buffer);
  const mapping = resolveMapping(input.fieldMapping, parsed.headers, placeholders);
  const rows = parsed.rows.map(row => validateRow(row, placeholders, mapping));
  const checksum = createHash("sha256").update(file.buffer).digest("hex");
  const storagePath = `${item.orders.order_number}/${orderItemId}/${randomUUID()}.csv`;
  const { error: uploadError } = await supabaseAdmin.storage.from(BUCKET).upload(
    storagePath,
    file.buffer,
    { contentType: "text/csv", upsert: false }
  );
  if (uploadError) throw new ApiError(500, "Unable to store CSV file");

  const job = await createVariableJob({
    p_order_item_id: orderItemId,
    p_user_id: user.id,
    p_file_name: path.basename(file.originalname).slice(0, 255),
    p_storage_path: storagePath,
    p_file_sha256: checksum,
    p_column_headers: parsed.headers,
    p_field_mapping: mapping,
    p_rows: rows,
  });
  return {
    ...formatJob(job),
    requiredRows: item.quantity,
    quantityMatches: job.total_rows === item.quantity,
    validationPreview: rows.filter(row => row.validationStatus === "invalid").slice(0, 10),
  };
};

export const listVariableJobs = async (user, orderItemId) => {
  const item = await getVariableOrderItem(orderItemId);
  verifyAccess(user, item);
  return (await getItemVariableJobs(orderItemId)).map(formatJob);
};

export const retrieveVariableJob = async (user, jobId) => {
  const job = await getVariableJob(jobId);
  const item = await getVariableOrderItem(job.order_item_id);
  verifyAccess(user, item);
  return formatJob(job);
};

export const retrieveVariableRows = async (user, jobId, filters) => {
  await retrieveVariableJob(user, jobId);
  const result = await getVariableRows(jobId, filters);
  return {
    pagination: result.pagination,
    rows: result.rows.map(row => ({
      id: row.id,
      rowNumber: row.row_number,
      rowData: row.row_data,
      mergedData: row.merged_data,
      validationStatus: row.validation_status,
      validationErrors: row.validation_errors,
      processingStatus: row.processing_status,
      fittingMetadata: row.fitting_metadata,
      errorMessage: row.error_message,
    })),
  };
};
