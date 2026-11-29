import api from "./api";

const base = "/admin/sales";

export async function getSalesSummary() {
  const response = await api.get(
    `${base}/summary`
  );

  return response.data.data;
}

export async function getAdminCustomers(
  params = {}
) {
  const response = await api.get(
    `${base}/customers`,
    { params }
  );

  return response.data.data;
}

export async function getAdminCustomer(id) {
  const response = await api.get(
    `${base}/customers/${id}`
  );

  return response.data.data;
}

export async function getAdminQuotes(
  params = {}
) {
  const response = await api.get(
    `${base}/quotes`,
    { params }
  );

  return response.data.data;
}

export async function getAdminQuote(id) {
  const response = await api.get(
    `${base}/quotes/${id}`
  );

  return response.data.data;
}

export async function cancelAdminQuote(
  id,
  reason
) {
  const response = await api.post(
    `${base}/quotes/${id}/cancel`,
    { reason }
  );

  return response.data.data;
}