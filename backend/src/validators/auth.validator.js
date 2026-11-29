
import { z } from "zod";

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name is required")
    .max(100),

  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .max(254)
    .toLowerCase(),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(72)
    .regex(/[A-Z]/, "Include an uppercase letter")
    .regex(/[a-z]/, "Include a lowercase letter")
    .regex(/[0-9]/, "Include a number")
    .regex(
      /[^A-Za-z0-9]/,
      "Include a special character"
    ),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),

  password: z
    .string()
    .min(1, "Password is required")
    .max(256),
}).strict();

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1).max(8192),
}).strict();
