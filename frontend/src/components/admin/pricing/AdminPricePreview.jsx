import { useState } from "react";

import {
  Calculator,
  AlertCircle,
} from "lucide-react";

import Button from "../../common/Button";

import {
  calculatePrice,
} from "../../../services/product.service";

import {
  formatCurrency,
} from "../../../utils/currency";

const inputClass =
  "w-full rounded-lg border border-line " +
  "bg-white px-3 py-2.5 text-sm " +
  "outline-none focus:border-accent";

export default function AdminPricePreview({
  product,
  materials,
  dimensions,
  options,
  optionValues,
}) {
  const activeMaterials = materials.filter(
    (material) => material.is_active
  );

  const activeOptions = options.filter(
    (option) => option.is_active
  );

  const [materialId, setMaterialId] = useState(
    activeMaterials.find(
      (material) => material.is_default
    )?.material_id ||
    activeMaterials[0]?.material_id ||
    ""
  );

  const [width, setWidth] = useState(
    dimensions?.default_width_mm || 50
  );

  const [height, setHeight] = useState(
    dimensions?.default_height_mm || 50
  );

  const [quantity, setQuantity] = useState(
    product.minimum_quantity || 1
  );

  const [selectedOptions, setSelectedOptions] =
    useState(() =>
      Object.fromEntries(
        activeOptions.map((option) => {
          const values = optionValues.filter(
            (value) =>
              value.option_id === option.id &&
              value.is_active
          );

          const selected =
            values.find(
              (value) => value.is_default
            ) ||
            (
              option.is_required
                ? values[0]
                : null
            );

          return [
            option.id,
            selected?.id || "",
          ];
        })
      )
    );

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  function invalidateResult() {
    setResult(null);
    setError("");
  }

  async function handleCalculate(event) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const payload = {
        productId: product.id,

        materialId,

        widthMm: Number(
          Number(width).toFixed(2)
        ),

        heightMm: Number(
          Number(height).toFixed(2)
        ),

        quantity: Number(quantity),

        options: Object.entries(selectedOptions)
          .filter(([optionId, valueId]) =>
            valueId &&
            activeOptions.some(
              (option) => option.id === optionId
            )
          )
          .map(([optionId, valueId]) => ({
            optionId,
            valueId,
          })),
      };

      const response =
        await calculatePrice(payload);

      if (!response?.pricing) {
        throw new Error(
          "Unexpected pricing response."
        );
      }

      setResult(response.pricing);
    } catch (error) {
      const details =
        error.response?.data?.errors;

      setError(
        Array.isArray(details) &&
        details.length > 0
          ? details.map(
              (item) => item.message
            ).join("; ")
          : error.response?.data?.message ||
            error.message ||
            "Unable to calculate price."
      );
    } finally {
      setLoading(false);
    }
  }

  if (
    !product.is_active ||
    !dimensions ||
    activeMaterials.length === 0
  ) {
    return (
      <div className="flex items-start gap-3
        rounded-xl border border-line
        bg-white p-5">

        <AlertCircle
          size={20}
          className="shrink-0 text-amber-600"
        />

        <p className="text-sm text-muted">
          Price preview requires an active product,
          configured dimensions, active materials
          and a valid pricing rule.
        </p>
      </div>
    );
  }

  const summaryRows = result
    ? [
        ["Unit price", result.unitPrice, 4],
        ["Subtotal", result.subtotal],
        [
          `Volume discount (${result.discountPercentage}%)`,
          -Number(result.discountAmount),
        ],
        ["Setup fee", result.setupFee],
        [
          "Minimum order adjustment",
          result.minimumOrderAdjustment,
        ],
        ["Net amount", result.netAmount],
        [
          `VAT (${result.taxPercentage}%)`,
          result.taxAmount,
        ],
      ]
    : [];

  return (
    <section className="rounded-xl border
      border-line bg-white p-5">

      <div className="mb-5 flex items-center gap-3">

        <Calculator
          size={23}
          className="text-accent"
        />

        <div>
          <h2 className="font-semibold text-primary">
            Live price calculator
          </h2>

          <p className="text-xs text-muted">
            Preview the actual customer pricing.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleCalculate}
        className="space-y-4"
      >
        <fieldset
          disabled={loading}
          className="grid grid-cols-1
            gap-4 sm:grid-cols-2"
        >
          <label className="sm:col-span-2">
            <span className="mb-2 block text-sm">
              Material
            </span>

            <select
              required
              value={materialId}
              onChange={(event) => {
                setMaterialId(event.target.value);
                invalidateResult();
              }}
              className={inputClass}
            >
              <option value="">
                Select material
              </option>

              {activeMaterials.map((material) => (
                <option
                  key={material.id}
                  value={material.material_id}
                >
                  {material.materialName}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-2 block text-sm">
              Width (mm)
            </span>

            <input
              type="number"
              required
              min={dimensions.min_width_mm}
              max={dimensions.max_width_mm}
              step="0.01"
              readOnly={
                !dimensions.allow_custom_dimensions
              }
              value={width}
              onChange={(event) => {
                setWidth(event.target.value);
                invalidateResult();
              }}
              className={inputClass}
            />
          </label>

          <label>
            <span className="mb-2 block text-sm">
              Height (mm)
            </span>

            <input
              type="number"
              required
              min={dimensions.min_height_mm}
              max={dimensions.max_height_mm}
              step="0.01"
              readOnly={
                !dimensions.allow_custom_dimensions
              }
              value={height}
              onChange={(event) => {
                setHeight(event.target.value);
                invalidateResult();
              }}
              className={inputClass}
            />
          </label>

          <label className="sm:col-span-2">
            <span className="mb-2 block text-sm">
              Quantity
            </span>

            <input
              type="number"
              required
              min={product.minimum_quantity}
              max={product.maximum_quantity}
              step="1"
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);
                invalidateResult();
              }}
              className={inputClass}
            />
          </label>

          {activeOptions.map((option) => (
            <label key={option.id}>

              <span className="mb-2 block text-sm">
                {option.name}
              </span>

              <select
                required={option.is_required}
                value={
                  selectedOptions[option.id] || ""
                }
                onChange={(event) => {
                  setSelectedOptions(
                    (previous) => ({
                      ...previous,
                      [option.id]:
                        event.target.value,
                    })
                  );

                  invalidateResult();
                }}
                className={inputClass}
              >
                <option value="">
                  Select {option.name}
                </option>

                {optionValues.filter(
                  (value) =>
                    value.option_id === option.id &&
                    value.is_active
                ).map((value) => (
                  <option
                    key={value.id}
                    value={value.id}
                  >
                    {value.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </fieldset>

        <Button
          type="submit"
          fullWidth
          loading={loading}
          disabled={loading}
        >
          <Calculator size={17} />
          Calculate price
        </Button>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg
            bg-red-50 p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {result && (
        <div className="mt-5 space-y-3
          border-t border-line pt-5">

          {summaryRows.map(
            ([label, value, digits]) => (
              <div
                key={label}
                className="flex items-center
                  justify-between gap-3 text-sm"
              >
                <span className="text-muted">
                  {label}
                </span>

                <span className="font-medium">
                  {formatCurrency(
                    value,
                    result.currency || "GBP",
                    digits || 2
                  )}
                </span>
              </div>
            )
          )}

          <div className="flex items-center
            justify-between gap-3
            border-t border-line pt-4">

            <span className="font-semibold">
              Total including VAT
            </span>

            <span className="text-2xl
              font-bold text-primary">

              {formatCurrency(
                result.totalAmount,
                result.currency || "GBP"
              )}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}