
import { z } from "zod";

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),

  phone: z
    .string()
    .trim()
    .min(5)
    .max(30)
    .regex(/^[0-9+()\-\s]+$/, "Invalid phone number")
    .nullable()
    .optional(),

  companyName: z
    .string()
    .trim()
    .max(150)
    .nullable()
    .optional(),
})
.strict()
.refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided",
  }
);
