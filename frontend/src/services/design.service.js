import api from "./api";

export async function getTemplates(productId) {
  const response = await api.get("/templates", {
    params: { productId },
  });

  return response.data.data;
}

export async function getTemplate(templateId) {
  const response = await api.get(
    `/templates/${templateId}`
  );

  return response.data.data;
}

export async function createDesign(payload) {
  const response = await api.post(
    "/designs",
    payload
  );

  return response.data.data;
}

export async function getDesign(designId) {
  const response = await api.get(
    `/designs/${designId}`
  );

  return response.data.data;
}

export async function getSavedDesigns(params = {}) {
  const response = await api.get("/designs", {
    params,
  });

  return response.data.data;
}

export async function createDesignVersion(
  designId,
  payload
) {
  const response = await api.post(
    `/designs/${designId}/versions`,
    payload
  );

  return response.data.data;
}

export async function uploadArtwork(file) {
  const formData = new FormData();

  formData.append("artwork", file);

  const response = await api.post(
    "/artwork/upload",
    formData
  );

  return response.data.data;
}

export async function addDesignToCart(payload) {
  const response = await api.post(
    "/cart/items",
    payload
  );

  return response.data.data;
}