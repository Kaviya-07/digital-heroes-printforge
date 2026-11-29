import api from "./api";
const base = "/admin/production";
export async function getProductionSummary() { return (await api.get(`${base}/summary`)).data.data; }
export async function getProductionJobs(params = {}) { return (await api.get(`${base}/jobs`, { params })).data.data; }
export async function getEligibleProductionItems() { return (await api.get(`${base}/eligible-items`)).data.data; }
export async function getProductionAdministrators() { return (await api.get(`${base}/administrators`)).data.data; }
export async function createProductionJob(payload) { return (await api.post(`${base}/jobs`, payload)).data.data; }
export async function getProductionJob(id) { return (await api.get(`${base}/jobs/${id}`)).data.data; }
export async function updateProductionPriority(id, priority) { return (await api.patch(`${base}/jobs/${id}/priority`, { priority })).data.data; }
export async function retryProductionJob(id) { return (await api.post(`${base}/jobs/${id}/retry`)).data.data; }
export async function cancelProductionJob(id) { return (await api.post(`${base}/jobs/${id}/cancel`)).data.data; }
export async function getProductionLogs(id, params = {}) { return (await api.get(`${base}/jobs/${id}/logs`, { params })).data.data; }
export async function getProductionFiles(id) { return (await api.get(`${base}/jobs/${id}/files`)).data.data; }
export async function getProductionFileUrl(id) { return (await api.get(`${base}/files/${id}/download`)).data.data; }
