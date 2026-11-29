import { describe, expect, it, vi } from "vitest";
import { authorize } from "../src/middleware/role.middleware.js";
import { loginSchema, refreshTokenSchema, registerSchema } from "../src/validators/auth.validator.js";

describe("authentication input and authorization", () => {
  it("normalizes valid registration email and rejects client-supplied roles", () => {
    const result = registerSchema.safeParse({ fullName: "Ada Lovelace", email: "ADA@example.com", password: "Secure123!" });
    expect(result.success).toBe(true);
    expect(result.data.email).toBe("ada@example.com");
    expect(registerSchema.safeParse({ fullName: "Ada Lovelace", email: "ada@example.com", password: "Secure123!", role: "admin" }).success).toBe(false);
  });

  it("rejects weak login fields and empty refresh tokens", () => {
    expect(loginSchema.safeParse({ email: "not-an-email", password: "x" }).success).toBe(false);
    expect(refreshTokenSchema.safeParse({ refreshToken: "" }).success).toBe(false);
  });

  it("allows an administrator and denies a customer", () => {
    const next = vi.fn();
    const middleware = authorize("admin");
    middleware({ user: { role: "admin" } }, {}, next);
    expect(next).toHaveBeenCalledTimes(1);
    const denied = vi.fn();
    middleware({ user: { role: "customer" } }, {}, denied);
    expect(denied).toHaveBeenCalledTimes(1);
    expect(denied.mock.calls[0][0].statusCode).toBe(403);
  });
});
