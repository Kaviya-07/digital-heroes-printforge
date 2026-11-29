
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),

  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  FRONTEND_URL: z.string().url(),

  SUPABASE_URL: z.string().url(),

  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  SUPABASE_ANON_KEY: z.string().min(1),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const invalidKeys = Object.keys(
    result.error.flatten().fieldErrors
  );

  console.error(
    "Invalid environment configuration for keys:",
    invalidKeys.join(", ")
  );

  throw new Error(
    `Environment validation failed for keys: ${invalidKeys.join(", ")}`
  );
}

const env = result.data;

export default env;
