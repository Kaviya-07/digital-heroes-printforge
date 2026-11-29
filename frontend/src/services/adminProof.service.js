import api from "./api";

const base = "/admin/proofs";
export async function getAdminProofSummary() { return (await api.get(`${base}/summary`)).data.data; }
export async function getAdminProofs(params = {}) { return (await api.get(base, { params })).data.data; }
export async function getAdminProofItem(orderItemId) { return (await api.get(`${base}/items/${orderItemId}`)).data.data; }
export async function getAdminProofAssets(orderItemId) { return (await api.get(`${base}/items/${orderItemId}/assets`)).data.data; }
export async function getOriginalArtworkDownload(assetId) { return (await api.get(`${base}/assets/${assetId}/download`)).data.data; }
export async function startOrderArtwork(orderId) { return (await api.post(`/proofs/orders/${orderId}/start-artwork`)).data.data; }
export async function uploadAdminProof(orderItemId, { file, title, adminNotes, onProgress }) {
  const body = new FormData();
  body.append("proof", file);
  body.append("title", title);
  if (adminNotes) body.append("adminNotes", adminNotes);
  return (await api.post(`/proofs/items/${orderItemId}`, body, {
    onUploadProgress: event => onProgress?.(event.total ? Math.round(event.loaded * 100 / event.total) : 0),
  })).data.data;
}
