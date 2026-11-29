
import { z } from "zod";

export const proofIdSchema =
  z.string().uuid();

export const publishProofSchema = z.object({

  title: z
    .string()
    .trim()
    .min(2)
    .max(150),

  adminNotes: z
    .string()
    .trim()
    .max(2000)
    .optional(),

}).strict();

export const reviewProofSchema = z.object({

  decision: z.enum([
    "approved",
    "changes_requested",
  ]),

  comments: z
    .string()
    .trim()
    .max(2000)
    .optional(),

}).strict().superRefine((data, ctx) => {

  if (
    data.decision === "changes_requested" &&
    !data.comments
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["comments"],
      message:
        "Please describe the required changes",
    });
  }

});
