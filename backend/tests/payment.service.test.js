import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const paymentQuery = {
    update: vi.fn(),
    eq: vi.fn(),
  };
  paymentQuery.update.mockReturnValue(paymentQuery);
  paymentQuery.eq.mockImplementation(field =>
    field === "order_id"
      ? Promise.resolve({ error: null })
      : paymentQuery
  );

  const stripe = {
    checkout: {
      sessions: {
        create: vi.fn(),
        retrieve: vi.fn(),
      },
    },
    webhooks: {
      constructEvent: vi.fn(),
    },
  };

  return {
    paymentQuery,
    rpc: vi.fn(),
    from: vi.fn(() => paymentQuery),
    stripe,
    getOwnedOrder: vi.fn(),
    getStripe: vi.fn(() => stripe),
  };
});

vi.mock("../src/config/stripe.js", () => ({ getStripe: mocks.getStripe }));
vi.mock("../src/config/supabase.js", () => ({
  supabaseAdmin: { rpc: mocks.rpc, from: mocks.from },
}));
vi.mock("../src/repositories/order.repository.js", () => ({
  getOwnedOrder: mocks.getOwnedOrder,
}));

import {
  createCheckoutSession,
  processStripeWebhook,
} from "../src/services/payment.service.js";

const order = {
  id: "order-1",
  order_number: "PF-1001",
  status: "order",
  payment_status: "pending",
  total_amount: "12.34",
  currency: "GBP",
};

const payment = {
  id: "payment-1",
  idempotency_key: "stripe-payment-1",
  amount: "12.34",
  currency: "GBP",
  checkout_session_id: null,
};

const event = (type, session, id = "evt-test-1") => ({
  id,
  type,
  livemode: false,
  data: { object: session },
});

describe("Stripe payment service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.FRONTEND_URL = "https://digital-heroes-printforge.vercel.app/";
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_mock_test_secret";
    mocks.getStripe.mockReturnValue(mocks.stripe);
    mocks.from.mockReturnValue(mocks.paymentQuery);
    mocks.paymentQuery.update.mockReturnValue(mocks.paymentQuery);
    mocks.paymentQuery.eq.mockImplementation(field =>
      field === "order_id"
        ? Promise.resolve({ error: null })
        : mocks.paymentQuery
    );
    mocks.stripe.checkout.sessions.create.mockResolvedValue({
      id: "cs_test_mock",
      url: "https://checkout.stripe.test/session",
    });
    mocks.stripe.checkout.sessions.retrieve.mockReset();
    mocks.stripe.webhooks.constructEvent.mockReset();
    mocks.rpc.mockReset();
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    mocks.getOwnedOrder.mockReset();
  });

  it("creates a GBP Checkout Session from the database reservation and deployed frontend URLs", async () => {
    mocks.getOwnedOrder.mockResolvedValue(order);
    mocks.rpc.mockResolvedValue({ data: payment, error: null });

    const result = await createCheckoutSession("user-1", "order-1");

    expect(result.checkoutUrl).toBe("https://checkout.stripe.test/session");
    expect(mocks.rpc).toHaveBeenCalledWith("reserve_order_payment", {
      p_user_id: "user-1",
      p_order_id: "order-1",
    });
    const [sessionInput, requestOptions] = mocks.stripe.checkout.sessions.create.mock.calls[0];
    expect(sessionInput.line_items[0].price_data).toMatchObject({
      currency: "gbp",
      unit_amount: 1234,
    });
    expect(sessionInput.success_url).toBe(
      "https://digital-heroes-printforge.vercel.app/payment/success?orderId=order-1&session_id={CHECKOUT_SESSION_ID}"
    );
    expect(sessionInput.cancel_url).toBe(
      "https://digital-heroes-printforge.vercel.app/payment/cancel?orderId=order-1"
    );
    expect(requestOptions.idempotencyKey).toBe("stripe-payment-1");
  });

  it("validates the raw webhook signature with STRIPE_WEBHOOK_SECRET", async () => {
    const rawBody = Buffer.from("{\"id\":\"evt-test-1\"}");
    mocks.stripe.webhooks.constructEvent.mockImplementation(() => {
      throw new Error("invalid signature");
    });

    await expect(processStripeWebhook(rawBody, "bad-signature")).rejects.toMatchObject({
      statusCode: 400,
      message: "Invalid webhook signature",
    });
    expect(mocks.stripe.webhooks.constructEvent).toHaveBeenCalledWith(
      rawBody,
      "bad-signature",
      "whsec_mock_test_secret"
    );
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rejects webhook processing when its signing secret is missing", async () => {
    const previousSecret = process.env.STRIPE_WEBHOOK_SECRET;
    process.env.STRIPE_WEBHOOK_SECRET = "";
    try {
      await expect(processStripeWebhook(Buffer.from("{}"), "signature"))
        .rejects.toMatchObject({ statusCode: 503 });
      expect(mocks.stripe.webhooks.constructEvent).not.toHaveBeenCalled();
    } finally {
      if (previousSecret === undefined) delete process.env.STRIPE_WEBHOOK_SECRET;
      else process.env.STRIPE_WEBHOOK_SECRET = previousSecret;
    }
  });

  it("rejects live-mode Stripe events in the test-payment integration", async () => {
    mocks.stripe.webhooks.constructEvent.mockReturnValue({
      ...event("checkout.session.completed", {}),
      livemode: true,
    });

    await expect(processStripeWebhook(Buffer.from("{}"), "valid-test-signature"))
      .rejects.toMatchObject({ statusCode: 400, message: "Live payments are not supported" });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("does not confirm a completed Checkout Session unless Stripe reports it paid", async () => {
    const session = {
      id: "cs_test_mock",
      mode: "payment",
      payment_status: "unpaid",
      metadata: { orderId: "order-1", paymentId: "payment-1" },
    };
    mocks.stripe.webhooks.constructEvent.mockReturnValue(
      event("checkout.session.completed", session)
    );

    await expect(processStripeWebhook(Buffer.from("{}"), "valid-test-signature"))
      .resolves.toEqual({ received: true, awaitingPayment: true });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("confirms only the signed paid event using Stripe amount and currency for database validation", async () => {
    const session = {
      id: "cs_test_mock",
      mode: "payment",
      payment_status: "paid",
      payment_intent: "pi_test_mock",
      amount_total: 1234,
      currency: "gbp",
      metadata: { orderId: "order-1", paymentId: "payment-1" },
    };
    mocks.stripe.webhooks.constructEvent.mockReturnValue(
      event("checkout.session.async_payment_succeeded", session, "evt-paid-1")
    );
    mocks.rpc.mockResolvedValue({ data: { success: true }, error: null });

    await processStripeWebhook(Buffer.from("{}"), "valid-test-signature");

    expect(mocks.rpc).toHaveBeenCalledWith("confirm_stripe_payment", {
      p_event_id: "evt-paid-1",
      p_event_type: "checkout.session.async_payment_succeeded",
      p_payment_id: "payment-1",
      p_order_id: "order-1",
      p_session_id: "cs_test_mock",
      p_provider_payment_id: "pi_test_mock",
      p_amount: "12.34",
      p_currency: "GBP",
    });
  });

  it("expires only the payment bound to the expired session", async () => {
    const session = {
      id: "cs_expired_mock",
      metadata: { orderId: "order-1", paymentId: "payment-1" },
    };
    mocks.stripe.webhooks.constructEvent.mockReturnValue(
      event("checkout.session.expired", session, "evt-expired-1")
    );

    await processStripeWebhook(Buffer.from("{}"), "valid-test-signature");

    expect(mocks.rpc).toHaveBeenCalledWith("expire_stripe_payment", {
      p_payment_id: "payment-1",
      p_order_id: "order-1",
      p_session_id: "cs_expired_mock",
    });
  });

  it("ignores unsupported event types", async () => {
    mocks.stripe.webhooks.constructEvent.mockReturnValue(
      event("payment_intent.payment_failed", {}, "evt-ignored-1")
    );

    await expect(processStripeWebhook(Buffer.from("{}"), "valid-test-signature"))
      .resolves.toEqual({ received: true, ignored: true });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
