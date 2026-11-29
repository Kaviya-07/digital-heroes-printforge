import { z } from "zod";

export const addressIdSchema = z.string().uuid();

export const savedAddressSchema = z.object({
  addressType: z.enum(["billing", "shipping"]),

  recipientName: z.string().trim().min(2).max(150),

  companyName: z.string().trim().max(150)
    .optional().default(""),

  phone: z.string().trim().max(30)
    .optional().default(""),

  addressLine1: z.string().trim().min(3).max(200),

  addressLine2: z.string().trim().max(200)
    .optional().default(""),

  city: z.string().trim().min(2).max(100),

  state: z.string().trim().max(100)
    .optional().default(""),

  postalCode: z.string().trim()
    .regex(
      /^(GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i,
      "Enter a valid UK postcode."
    ),

  country: z.literal("GB").default("GB"),
}).strict();