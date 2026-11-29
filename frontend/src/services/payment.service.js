import api from "./api";

export async function createPaymentSession(orderId) {
  const response = await api.post(
    `/payments/checkout/${orderId}`
  );

  return response.data.data;
}

export async function getPaymentStatus(orderId) {
  const response = await api.get(
    `/payments/status/${orderId}`
  );

  return response.data.data;
}

export async function getInvoice(orderId) {
  const response = await api.get(
    `/invoices/${orderId}`
  );

  return response.data.data;
}

export async function downloadInvoice(orderId) {
  const response = await api.get(
    `/invoices/${orderId}/download`
  );

  return response.data.data;
}

export async function redirectToPayment(orderId) {
  const result = await createPaymentSession(
    orderId
  );

  if (!result.checkoutUrl) {
    throw new Error(
      "Payment checkout URL was not returned."
    );
  }

  const url = new URL(result.checkoutUrl);

  if (
    url.protocol !== "https:" ||
    url.hostname !== "checkout.stripe.com"
  ) {
    throw new Error(
      "Invalid payment checkout URL."
    );
  }

  window.location.assign(url.href);
}