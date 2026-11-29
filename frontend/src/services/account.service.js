import api from "./api";

export async function getProfile() {
  const response = await api.get("/users/profile");
  return response.data.data;
}

export async function updateProfile(payload) {
  const response = await api.patch(
    "/users/profile",
    payload
  );

  return response.data.data;
}

export async function getSavedDesigns(params = {}) {
  const response = await api.get("/designs", {
    params,
  });

  return response.data.data;
}

export async function getSavedDesign(designId) {
  const response = await api.get(
    `/designs/${designId}`
  );

  return response.data.data;
}

export async function getAddresses() {
  const response = await api.get("/users/addresses");
  return response.data.data;
}

export async function createAddress(payload) {
  const response = await api.post(
    "/users/addresses",
    payload
  );

  return response.data.data;
}

export async function updateAddress(id, payload) {
  const response = await api.patch(
    `/users/addresses/${id}`,
    payload
  );

  return response.data.data;
}

export async function deleteAddress(id) {
  const response = await api.delete(
    `/users/addresses/${id}`
  );

  return response.data.data;
}

export function extractList(result, key) {
  if (Array.isArray(result)) {
    return result;
  }

  if (Array.isArray(result?.[key])) {
    return result[key];
  }

  if (Array.isArray(result?.items)) {
    return result.items;
  }

  if (Array.isArray(result?.data)) {
    return result.data;
  }

  return [];
}

export function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}