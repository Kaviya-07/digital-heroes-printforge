import api from "./api";

const baseUrl = "/admin/catalogue";

export async function getCatalogue(resource) {
  const response = await api.get(
    `${baseUrl}/${resource}`
  );

  return response.data.data;
}

export async function createCatalogue(resource, payload) {
  const response = await api.post(
    `${baseUrl}/${resource}`,
    payload
  );

  return response.data.data;
}

export async function updateCatalogue(
  resource,
  id,
  payload
) {
  const response = await api.put(
    `${baseUrl}/${resource}/${id}`,
    payload
  );

  return response.data.data;
}