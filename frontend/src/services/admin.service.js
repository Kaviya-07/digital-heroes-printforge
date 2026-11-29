import api from "./api";

// DASHBOARD

export async function getAdminDashboard() {
  const response = await api.get(
    "/admin/dashboard"
  );

  return response.data.data;
}

// ORDER MANAGEMENT

export async function getAdminOrders(filters = {}) {
  const response = await api.get(
    "/admin/orders",
    {
      params: filters,
    }
  );

  return response.data.data;
}

export async function getAdminOrder(orderId) {
  const response = await api.get(
    `/admin/orders/${orderId}`
  );

  return response.data.data;
}

export async function updateAdminOrderStatus(
  orderId,
  payload
) {
  const response = await api.patch(
    `/admin/orders/${orderId}/status`,
    payload
  );

  return response.data.data;
}

export async function updateAdminOrderNotes(
  orderId,
  notes
) {
  const response = await api.patch(
    `/admin/orders/${orderId}/notes`,
    { notes }
  );

  return response.data.data;
}