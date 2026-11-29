import { supabaseAdmin } from "../config/supabase.js";
import ApiError from "../utils/ApiError.js";

const rpc = async (name, args) => { const { data, error } = await supabaseAdmin.rpc(name, args); if (error) throw new ApiError(500, `Production database operation ${name} failed: ${error.message}`); return data; };
export const claimJob = (workerId, lease, attempts) => rpc("production_claim_next_job", { p_worker_id: workerId, p_lease_seconds: lease, p_max_attempts: attempts });
export const heartbeat = (job, token, worker, lease) => rpc("production_heartbeat", { p_job_id: job, p_lease_token: token, p_worker_id: worker, p_lease_seconds: lease });
export const assertLease = (job, token) => rpc("production_assert_lease", { p_job_id: job, p_lease_token: token });
export const writeLog = (job, token, level, message, details = {}) => rpc("production_write_log", { p_job_id: job, p_lease_token: token, p_level: level, p_message: message, p_details: details });
export const recordRow = (job, token, row, status, fitting = [], category = null, message = null) => rpc("production_record_row", { p_job_id: job, p_lease_token: token, p_row_id: row, p_status: status, p_fitting_metadata: fitting, p_error_category: category, p_error_message: message });
export const registerFile = (job, token, file) => rpc("production_register_file", { p_job_id: job, p_lease_token: token, p_file: file });
export const completeJob = (job, token, attempt) => rpc("production_complete_job", { p_job_id: job, p_lease_token: token, p_attempt_id: attempt });
export const failJob = (job, token, category, message, retryable, delay) => rpc("production_fail_job", { p_job_id: job, p_lease_token: token, p_category: category, p_message: message, p_retryable: retryable, p_retry_delay_seconds: delay });
export const finalizeCancel = (job, token) => rpc("production_finalize_cancel", { p_job_id: job, p_lease_token: token });
export async function validRows(batchId) { const out = []; let from = 0; while (true) { const { data, error } = await supabaseAdmin.from("variable_data_rows").select("id,row_number,row_data").eq("variable_data_job_id", batchId).eq("validation_status", "valid").order("row_number").range(from, from + 499); if (error) throw new ApiError(500, "Unable to read validated production rows"); out.push(...(data || [])); if (!data || data.length < 500) return out; from += 500; } }
