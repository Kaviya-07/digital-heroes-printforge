import { describe, expect, it } from "vitest";
import { createVersionSchema } from "../src/validators/design.validator.js";
import { addCartItemSchema } from "../src/validators/cart.validator.js";

const productId = "00000000-0000-4000-8000-000000000001";
const materialId = "00000000-0000-4000-8000-000000000002";
const versionId = "00000000-0000-4000-8000-000000000003";

describe("artwork editor API payload contracts", () => {
  it("accepts the exact saved-design payload emitted by ArtworkEditorPage", () => {
    const payload = { widthMm: 210, heightMm: 150, editorJson: { version: "6.9.1", objects: [] }, productConfiguration: { options: [] }, artworkIds: [] };
    expect(createVersionSchema.safeParse(payload).success).toBe(true);
  });

  it("keeps design-only metadata out of the cart request while preserving validation", () => {
    const payload = { productId, materialId, widthMm: 210, heightMm: 150, quantity: 10, options: [], designVersionId: versionId };
    expect(addCartItemSchema.safeParse(payload).success).toBe(true);
    expect(addCartItemSchema.safeParse({ ...payload, editorJson: {}, printDpi: 300 }).success).toBe(false);
  });
});
