import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const createDesignSchema = z.object({
  productId: z.string().uuid(),

  templateId: z.string().uuid().nullable().optional(),

  name: z.string().trim().min(1).max(150),

  designMethod: z
    .enum(["editor", "template", "upload"])
    .default("editor"),
}).strict();

export const updateDesignSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),

  isFavourite: z.boolean().optional(),

  status: z.enum(["draft", "saved", "archived"])
    .optional(),
}).strict().refine(
  data => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);

export const createVersionSchema = z.object({
  widthMm: z.number().positive().max(10000),

  heightMm: z.number().positive().max(10000),

  editorJson: z.record(
    z.string(),
    z.unknown()
  ).default({}),

  productConfiguration: z.record(
    z.string(),
    z.unknown()
  ).default({}),

  artworkIds: z.array(
    z.string().uuid()
  ).max(20).default([]),

  versionNotes: z.string().max(1000).optional(),
}).strict();