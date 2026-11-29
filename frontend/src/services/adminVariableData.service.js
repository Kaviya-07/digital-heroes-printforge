import api from "./api";
const base = "/admin/variable-data";
export async function getVariableSummary() { return (await api.get(`${base}/summary`)).data.data; }
export async function getVariableProducts() { return (await api.get(`${base}/products`)).data.data; }
export async function getVariableJobs(params = {}) { return (await api.get(`${base}/jobs`, { params })).data.data; }
export async function getVariableJob(id) { return (await api.get(`${base}/jobs/${id}`)).data.data; }
export async function getVariableRows(id, params = {}) { return (await api.get(`${base}/jobs/${id}/rows`, { params })).data.data; }
export async function getVariableCsvUrl(id) { return (await api.get(`${base}/jobs/${id}/download`)).data.data; }
export async function downloadValidationErrors(id) { return (await api.get(`${base}/jobs/${id}/errors/download`, { responseType: "blob" })).data; }
export async function replaceVariableCsv(orderItemId, file, fieldMapping = {}) { const body = new FormData(); body.append("file", file); body.append("fieldMapping", JSON.stringify(fieldMapping)); return (await api.post(`/variable-data/order-items/${orderItemId}/jobs`, body)).data.data; }
