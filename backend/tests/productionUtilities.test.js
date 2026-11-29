import { describe, expect, it } from "vitest";
import { calculatePrintDimensions } from "../src/utils/printDimensions.js";
import { sha256, sourceChecksum } from "../src/utils/fileChecksum.js";
import { productionStoragePath } from "../src/utils/productionPaths.js";

describe("production utility contracts", () => {
  it("calculates the required 210 x 150 mm trim plus 3 mm bleed at 300 DPI", () => {
    const result = calculatePrintDimensions({ widthMm: 210, heightMm: 150, bleedMm: 3, dpi: 300 });
    expect(result.fullWidthMm).toBe(216);
    expect(result.fullHeightMm).toBe(156);
    expect(result.widthPx).toBe(2551);
    expect(result.heightPx).toBe(1843);
    expect(result.pageWidthPt).toBeCloseTo(612.283, 2);
  });

  it("uses canonical JSON property order for stable source checksums", () => {
    expect(sourceChecksum({ b: 2, a: 1 })).toBe(sourceChecksum({ a: 1, b: 2 }));
    expect(sha256("sample")).toBe("af2bdbe1aa9b6ec1e2ade1d694f41fc71a831d0268e9891562113d8a62add1bf");
  });

  it("creates attempt scoped private paths and rejects traversal segments", () => {
    const context = { orderNumber: "PF-123", orderItemId: "item-1", productionJobId: "job-1", attemptId: "attempt-1" };
    expect(productionStoragePath(context, "batch/0001.pdf")).toBe("production-files/PF-123/item-1/job-1/attempt-1/batch/0001.pdf");
    expect(() => productionStoragePath(context, "../private.pdf")).toThrow();
    expect(() => productionStoragePath(context, "batch\\..\\private.pdf")).toThrow();
  });
});
