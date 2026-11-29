import api from "./api";

export async function createQuote(
  customerNotes = ""
) {
  const response = await api.post(
    "/quotes",
    { customerNotes }
  );

  return response.data.data;
}

export async function getQuotes(params = {}) {
  const response = await api.get("/quotes", {
    params,
  });

  return response.data.data;
}

export async function getQuote(quoteId) {
  const response = await api.get(
    `/quotes/${quoteId}`
  );

  return response.data.data;
}

export async function createOrder(payload) {
  const response = await api.post(
    "/orders",
    payload
  );

  return response.data.data;
}

export async function getOrders(params = {}) {
  const response = await api.get("/orders", {
    params,
  });

  return response.data.data;
}

export async function getOrder(orderId) {
  const response = await api.get(
    `/orders/${orderId}`
  );

  return response.data.data;
}

export async function getOrderTracking(orderId) {
  const response = await api.get(
    `/orders/${orderId}/tracking`
  );

  return response.data.data;
}

export async function reorder(orderId) {
  const response = await api.post(
    `/orders/${orderId}/reorder`
  );

  return response.data.data;
}