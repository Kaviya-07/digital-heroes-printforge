import { describe, expect, it, vi } from "vitest";
import request from "supertest";

const { processStripeWebhook } = vi.hoisted(() => ({
  processStripeWebhook: vi.fn().mockResolvedValue({ received: true }),
}));

vi.mock("../src/services/payment.service.js", () => ({
  createCheckoutSession: vi.fn(),
  retrievePaymentStatus: vi.fn(),
  processStripeWebhook,
}));

vi.mock("../src/config/supabase.js", () => ({
  supabaseAdmin: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: [], error: null }),
    })),
    rpc: vi.fn(),
  },
  createAuthClient: vi.fn(),
  default: {},
}));

import app from "../src/app.js";

describe("Stripe webhook HTTP route", () => {
  it("passes the exact raw request Buffer before JSON parsing", async () => {
    const rawBody = Buffer.from('{"id":"evt_test_raw"}');
    const response = await request(app)
      .post("/api/payments/webhook")
      .set("Content-Type", "application/json")
      .set("Stripe-Signature", "mock-signature")
      .send(rawBody.toString());

    expect(response.status).toBe(200);
    expect(processStripeWebhook).toHaveBeenCalledWith(
      expect.any(Buffer),
      "mock-signature"
    );
    expect(processStripeWebhook.mock.calls[0][0].toString()).toBe(rawBody.toString());
  });
});
