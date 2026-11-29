import { z } from "zod";

const uuid = z.string().uuid();
const placeholder = z.object({
  fieldKey: z.string().trim().regex(/^[a-z][a-z0-9_]{1,49}$/),
  fieldLabel: z.string().trim().min(1).max(100),
  fieldType: z.enum(["text", "number"]),
  canvasObjectId: z.string().trim().min(1).max(120),
  defaultValue: z.string().max(500).optional().default(""),
  maximumLength: z.coerce.number().int().min(1).max(1000).nullable().optional(),
  isRequired: z.boolean().default(false),
  autoFit: z.boolean().default(true),
}).strict();

export const templateSaveSchema = z.object({
  productId: uuid,
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).optional().default(""),
  widthMm: z.coerce.number().positive().max(10000),
  heightMm: z.coerce.number().positive().max(10000),
  bleedMm: z.coerce.number().min(0).max(100),
  safeMarginMm: z.coerce.number().min(0).max(100),
  printDpi: z.coerce.number().int().min(72).max(1200),
  editorJson: z.record(z.string(), z.unknown()),
  placeholders: z.array(placeholder).max(100).default([]),
  supportsVariableData: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
}).strict().superRefine((data, ctx) => {
  const keys = data.placeholders.map(item => item.fieldKey.toLowerCase());
  if (new Set(keys).size !== keys.length) {
    ctx.addIssue({ code: "custom", path: ["placeholders"], message: "Placeholder field keys must be unique." });
  }
  if (data.placeholders.length && !data.supportsVariableData) {
    ctx.addIssue({ code: "custom", path: ["supportsVariableData"], message: "Enable variable data to add placeholders." });
  }
  const objects = Array.isArray(data.editorJson?.objects) ? data.editorJson.objects : [];
  for (const [index, object] of objects.entries()) {
    if (typeof object?.src === "string" && object.src && !/^data:image\/(?:png|jpeg|webp);base64,/i.test(object.src)) {
      ctx.addIssue({ code: "custom", path: ["editorJson", "objects", index, "src"], message: "Only embedded PNG, JPG or WebP images are allowed in templates." });
    }
  }
});

export const templateStatusSchema = z.object({ isActive: z.boolean() }).strict();
export const galleryStatusSchema = z.object({ isPublished: z.boolean() }).strict();
export const galleryItemSchema = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).optional().default(""),
  altText: z.string().trim().min(1).max(250),
  categoryId: uuid,
  productId: uuid.nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).max(100000).default(0),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(false),
}).strict();
export const galleryCategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  description: z.string().trim().max(500).optional().default(""),
  displayOrder: z.coerce.number().int().min(0).max(100000).default(0),
  isActive: z.boolean().default(true),
}).strict();
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  search: z.string().trim().max(100).optional().default(""),
  productId: uuid.optional(),
  categoryId: uuid.optional(),
  status: z.enum(["all", "active", "inactive", "published", "unpublished"]).optional().default("all"),
}).passthrough();
