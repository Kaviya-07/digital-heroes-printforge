import { supabaseAdmin } from "../config/supabase.js";
import { createSignedUrl } from "./storage.service.js";
import { getVariableRows } from "../repositories/variableData.repository.js";
import { retrieveVariableJob } from "./variableData.service.js";
import ApiError from "../utils/ApiError.js";

const fail = (error, message) => { if (error) { console.error("Admin variable data query failed", { code: error.code }); throw new ApiError(500, message); } };
const pageInfo = (page, limit, total) => ({ page, limit, totalRecords: total || 0, totalPages: Math.ceil((total || 0) / limit) });
const baseQuery = () => supabaseAdmin.from("admin_variable_data_queue").select("*", { count: "exact" });
function applyFilters(query, f) {
  if (f.status) query = query.eq("status", f.status);
  if (f.productId) query = query.eq("product_id", f.productId);
  if (f.orderItemId) query = query.eq("order_item_id", f.orderItemId);
  if (f.dateFrom) query = query.gte("created_at", `${f.dateFrom}T00:00:00.000Z`);
  if (f.dateTo) query = query.lte("created_at", `${f.dateTo}T23:59:59.999Z`);
  if (f.search) { const s = f.search.replace(/[^\p{L}\p{N}\s_@.-]/gu, " ").trim(); if (s) query = query.or(`original_file_name.ilike.%${s}%,product_name.ilike.%${s}%,order_number.ilike.%${s}%,customer_name.ilike.%${s}%,customer_company.ilike.%${s}%`); }
  return query;
}
const serialize = row => ({ ...row, order: { id: row.order_id, order_number: row.order_number, status: row.order_status, payment_status: row.payment_status, user_id: row.user_id }, item: { id: row.order_item_id, product_id: row.product_id, product_name: row.product_name, quantity: row.order_quantity }, customer: { full_name: row.customer_name, company_name: row.customer_company } });
export async function getVariableSummary() {
  const { data, error } = await supabaseAdmin.from("admin_variable_data_summary").select("*").single(); fail(error, "Unable to load CSV summary");
  return { totalBatches: data.total_batches, validatedBatches: data.validated_batches, invalidBatches: data.invalid_batches, processingBatches: data.processing_batches, completedBatches: data.completed_batches, totalRecords: data.total_records };
}
export async function getVariableProducts() { const { data, error } = await supabaseAdmin.from("products").select("id,name").order("name").limit(1000); fail(error, "Unable to retrieve products"); return data || []; }
export async function listVariableJobs(filters) {
  const from = (filters.page - 1) * filters.limit;
  const { data, error, count } = await applyFilters(baseQuery(), filters).order("created_at", { ascending: false }).range(from, from + filters.limit - 1);
  fail(error, "Unable to retrieve CSV jobs");
  return { items: (data || []).map(serialize), pagination: pageInfo(filters.page, filters.limit, count) };
}
export async function getVariableJobDetails(id) {
  const job = await retrieveVariableJob({ role: "admin" }, id);
  const { data, error } = await baseQuery().eq("id", id).single(); fail(error, "Unable to retrieve CSV details");
  const item = { quantity: data.order_quantity };
  return { ...serialize(data), processedRows: job.processedRows, failedRows: job.failedRows, requiredRows: item.quantity, quantityMatches: Number(job.totalRows) === Number(item.quantity) };
}
export async function getVariableJobRows(id, filters) { await getVariableJobDetails(id); const result = await getVariableRows(id, filters); return { ...result, pagination: result.pagination }; }
export async function getOriginalCsvUrl(id) { const { data, error } = await supabaseAdmin.from("variable_data_jobs").select("storage_bucket,storage_path,original_file_name").eq("id", id).single(); fail(error, "Unable to retrieve CSV file"); return { url: await createSignedUrl(data.storage_bucket, data.storage_path, 300, data.original_file_name), expiresIn: 300 }; }
const csvCell = value => { let s = typeof value === "string" ? value : JSON.stringify(value ?? ""); if (/^[\s\u0000-\u001f]*[=+@\-]/.test(s)) s = `'${s}`; return `"${s.replaceAll('"', '""')}"`; };
export async function getValidationErrorCsv(id) { const detail = await getVariableJobDetails(id); const lines = [["row_number", "field", "message", "row_data"].map(csvCell).join(",")]; const first = await getVariableRows(id, { page: 1, limit: 100, status: "invalid" }); for (let page = 1; page <= first.pagination.totalPages; page++) { const batch = page === 1 ? first : await getVariableRows(id, { page, limit: 100, status: "invalid" }); for (const row of batch.rows || []) for (const e of row.validation_errors || []) lines.push([row.row_number, e.field, e.message, row.row_data].map(csvCell).join(",")); } if (lines.length === 1) throw new ApiError(404, "No validation errors are available"); return { filename: `validation-errors-${detail.id}.csv`, csv: `\uFEFF${lines.join("\r\n")}` }; }
