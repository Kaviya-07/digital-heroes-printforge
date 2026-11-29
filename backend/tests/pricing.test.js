import { describe, expect, it } from "vitest";
import { calculatePricing } from "../src/utils/pricingCalculator.js";

const baseRule = overrides => ({ pricing_type: "fixed", base_unit_price: "10", setup_fee: "5", minimum_order_price: "0", currency: "GBP", tax_rates: { rate_percentage: "20" }, volume_discounts: [], ...overrides });

describe("Decimal product pricing", () => {
  it("applies material and option prices, a quantity discount, setup fee and tax", () => {
    const result = calculatePricing({ rule: baseRule({ volume_discounts: [{ is_active: true, minimum_quantity: 10, discount_percentage: 10 }] }), material: { price_multiplier: "1.5", additional_unit_price: "2" }, selectedOptions: [{ price_multiplier: "2", additional_unit_price: "1" }], widthMm: 100, heightMm: 50, quantity: 10 });
    expect(result.unitPrice).toBe("33.0000");
    expect(result.subtotal).toBe("330.00");
    expect(result.discountAmount).toBe("33.00");
    expect(result.netAmount).toBe("302.00");
    expect(result.taxAmount).toBe("60.40");
    expect(result.totalAmount).toBe("362.40");
  });

  it("calculates area and perimeter charges from millimetres", () => {
    const material = { price_multiplier: 1, additional_unit_price: 0 };
    const area = calculatePricing({ rule: baseRule({ pricing_type: "area", base_unit_price: 2, price_per_square_cm: 0.2, setup_fee: 0, tax_rates: { rate_percentage: 0 } }), material, widthMm: 100, heightMm: 50, quantity: 2 });
    expect(area.dimensions.areaCm2).toBe(50);
    expect(area.unitPrice).toBe("12.0000");
    const perimeter = calculatePricing({ rule: baseRule({ pricing_type: "perimeter", base_unit_price: 1, price_per_linear_cm: 0.5, setup_fee: 0, tax_rates: { rate_percentage: 0 } }), material, widthMm: 100, heightMm: 50, quantity: 1 });
    expect(perimeter.dimensions.perimeterCm).toBe(30);
    expect(perimeter.unitPrice).toBe("16.0000");
  });

  it("selects the greatest eligible active discount and enforces minimum order price", () => {
    const result = calculatePricing({ rule: baseRule({ base_unit_price: 1, minimum_order_price: 50, volume_discounts: [{ is_active: true, minimum_quantity: 2, discount_percentage: 5 }, { is_active: true, minimum_quantity: 5, discount_percentage: 20 }, { is_active: false, minimum_quantity: 5, discount_percentage: 90 }], tax_rates: { rate_percentage: 0 } }), material: { price_multiplier: 1, additional_unit_price: 0 }, widthMm: 10, heightMm: 10, quantity: 5 });
    expect(result.discountPercentage).toBe(20);
    expect(result.minimumOrderAdjustment).toBe("41.00");
    expect(result.netAmount).toBe("50.00");
  });
});
