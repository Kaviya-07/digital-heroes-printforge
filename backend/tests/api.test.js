import { describe, expect, it, vi } from "vitest";
import request from "supertest";

const { supabaseAdmin } = vi.hoisted(() => {
  const query = {
    select: vi.fn(),
    limit: vi.fn(),
  };
  query.select.mockReturnValue(query);
  query.limit.mockResolvedValue({ data: [], error: null });
  return { supabaseAdmin: { from: vi.fn(() => query) } };
});

vi.mock("../src/config/supabase.js", () => ({
  supabaseAdmin,
  createAuthClient: vi.fn(),
  default: supabaseAdmin,
}));

import app from "../src/app.js";
import vercelHandler from "../index.js";
import { getStripe } from "../src/config/stripe.js";

describe("public API smoke routes", () => {
  it("serves root and API health without touching database state", async () => {
    expect(vercelHandler).toBe(app);
    const root = await request(app).get("/");
    expect(root.status).toBe(200);
    expect(root.body.success).toBe(true);
    const health = await request(app).get("/api/health");
    expect(health.status).toBe(200);
    expect(health.body.message).toBe("PrintForge API is running");
  });

  it("returns the standard not-found response for an unknown endpoint", async () => {
    const response = await request(app).get("/api/no-such-route");
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  it("checks database connectivity using an existing migrated table", async () => {
    const response = await request(app).get("/api/health/database");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("connected");
    expect(supabaseAdmin.from).toHaveBeenCalledWith("products");
  });

  it("keeps health available without Stripe and rejects unconfigured payment operations", async () => {
    const previousKey = process.env.STRIPE_SECRET_KEY;
    process.env.STRIPE_SECRET_KEY = "";
    try {
      const health = await request(app).get("/api/health");
      expect(health.status).toBe(200);
      expect(() => getStripe()).toThrow("Stripe test payment is not configured");
    } finally {
      if (previousKey === undefined) delete process.env.STRIPE_SECRET_KEY;
      else process.env.STRIPE_SECRET_KEY = previousKey;
    }
  });
});
