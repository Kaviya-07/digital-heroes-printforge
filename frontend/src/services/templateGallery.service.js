import api from "./api";

export async function getAdminTemplates(params = {}) { return (await api.get("/admin/templates", { params })).data.data; }
export async function getAdminTemplate(id) { return (await api.get(`/admin/templates/${id}`)).data.data; }
export async function createAdminTemplate(payload) { return (await api.post("/admin/templates", payload)).data.data; }
export async function updateAdminTemplate(id, payload) { return (await api.patch(`/admin/templates/${id}`, payload)).data.data; }
export async function updateTemplateStatus(id, isActive) { return (await api.patch(`/admin/templates/${id}/status`, { isActive })).data.data; }
export async function saveTemplatePreview(id, previewDataUrl) { return (await api.post(`/admin/templates/${id}/preview`, { previewDataUrl })).data.data; }
export async function getAdminGallery(params = {}) { return (await api.get("/admin/gallery", { params })).data.data; }
export async function getGalleryCategories(admin = false) { return (await api.get(admin ? "/admin/gallery/categories" : "/gallery/categories")).data.data; }
export async function createGalleryCategory(payload) { return (await api.post("/admin/gallery/categories", payload)).data.data; }
export async function updateGalleryCategory(id, payload) { return (await api.patch(`/admin/gallery/categories/${id}`, payload)).data.data; }
export async function createGalleryItem(form) { return (await api.post("/admin/gallery", form)).data.data; }
export async function updateGalleryItem(id, payload) { return (await api.patch(`/admin/gallery/${id}`, payload)).data.data; }
export async function setGalleryPublished(id, isPublished) { return (await api.patch(`/admin/gallery/${id}/status`, { isPublished })).data.data; }
export async function getPublicGallery(params = {}) { return (await api.get("/gallery", { params })).data.data; }
