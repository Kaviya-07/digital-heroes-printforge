import api from "./api";

export async function getPlaceholders(orderItemId) {
  const response = await api.get(
    `/variable-data/items/${orderItemId}/placeholders`
  );

  return response.data.data;
}

export async function uploadVariableData(
  orderItemId,
  file,
  fieldMapping
) {
  const formData = new FormData();

  formData.append("csv", file);

  formData.append(
    "fieldMapping",
    JSON.stringify(fieldMapping)
  );

  const response = await api.post(
    `/variable-data/items/${orderItemId}/upload`,
    formData
  );

  return response.data.data;
}

export async function getVariableDataJobs(orderItemId) {
  const response = await api.get(
    `/variable-data/items/${orderItemId}/jobs`
  );

  return response.data.data;
}

export async function getVariableDataJob(jobId) {
  const response = await api.get(
    `/variable-data/jobs/${jobId}`
  );

  return response.data.data;
}

export async function getVariableDataRows(
  jobId,
  page = 1,
  limit = 20
) {
  const response = await api.get(
    `/variable-data/jobs/${jobId}/rows`,
    {
      params: { page, limit },
    }
  );

  return response.data.data;
}