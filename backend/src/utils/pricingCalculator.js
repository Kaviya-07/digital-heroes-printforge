
import Decimal from "decimal.js";
import ApiError from "./ApiError.js";

const D = (value) => new Decimal(value ?? 0);

const money = (value) =>
  D(value)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    .toFixed(2);

export const calculatePricing = ({
  rule,
  material,
  selectedOptions = [],
  widthMm,
  heightMm,
  quantity,
}) => {
  const area = D(widthMm)
    .times(heightMm)
    .div(100);

  const perimeter = D(widthMm)
    .plus(heightMm)
    .times(2)
    .div(10);

  let baseUnitPrice = D(rule.base_unit_price);

  switch (rule.pricing_type) {
    case "fixed":
      break;

    case "area":
      baseUnitPrice = baseUnitPrice.plus(
        area.times(rule.price_per_square_cm)
      );
      break;

    case "perimeter":
      baseUnitPrice = baseUnitPrice.plus(
        perimeter.times(rule.price_per_linear_cm)
      );
      break;

    default:
      throw new ApiError(
        500,
        "Unsupported pricing method"
      );
  }

  let multiplier = D(
    material.price_multiplier ?? 1
  );

  let additionalPrice = D(
    material.additional_unit_price
  );

  for (const option of selectedOptions) {
    multiplier = multiplier.times(
      option.price_multiplier ?? 1
    );

    additionalPrice = additionalPrice.plus(
      option.additional_unit_price
    );
  }

 const unitPrice = baseUnitPrice
  .times(multiplier)
  .plus(additionalPrice)
  .toDecimalPlaces(
    4,
    Decimal.ROUND_HALF_UP
  );

  const subtotal = unitPrice
    .times(quantity)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  const applicableDiscount =
    [...(rule.volume_discounts ?? [])]
      .filter(
        (item) =>
          item.is_active &&
          quantity >= item.minimum_quantity
      )
      .sort(
        (a, b) =>
          b.minimum_quantity -
          a.minimum_quantity
      )[0];

  const discountPercentage = D(
    applicableDiscount?.discount_percentage
  );

  const discountAmount = subtotal
    .times(discountPercentage)
    .div(100)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  const setupFee = D(rule.setup_fee);

  const calculatedNet = subtotal
    .minus(discountAmount)
    .plus(setupFee);

  const minimumOrderPrice = D(
    rule.minimum_order_price
  );

  const minimumOrderAdjustment = Decimal.max(
    0,
    minimumOrderPrice.minus(calculatedNet)
  );

  const netAmount = calculatedNet
    .plus(minimumOrderAdjustment)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  const taxPercentage = D(
    rule.tax_rates.rate_percentage
  );

  const taxAmount = netAmount
    .times(taxPercentage)
    .div(100)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  const totalAmount = netAmount.plus(taxAmount);

  return {
    currency: rule.currency,

    pricingType: rule.pricing_type,

    quantity,

    dimensions: {
      widthMm,
      heightMm,
      areaCm2: area.toNumber(),
      perimeterCm: perimeter.toNumber(),
    },

    baseUnitPrice: baseUnitPrice.toFixed(4),

    unitPrice: unitPrice.toFixed(4),

    subtotal: money(subtotal),

    discountPercentage:
      discountPercentage.toNumber(),

    discountAmount: money(discountAmount),

    setupFee: money(setupFee),

    minimumOrderAdjustment:
      money(minimumOrderAdjustment),

    netAmount: money(netAmount),

    taxPercentage: taxPercentage.toNumber(),

    taxAmount: money(taxAmount),

    totalAmount: money(totalAmount),

    effectiveUnitPriceIncludingTax:
      money(totalAmount.div(quantity)),
  };
};
