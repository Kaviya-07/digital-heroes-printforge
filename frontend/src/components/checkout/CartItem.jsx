import {
  useEffect,
  useState,
} from "react";

import {
  Layers,
  Minus,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import Button from "../common/Button";

import {
  formatCurrency,
} from "../../utils/currency";

export default function CartItem({
  item,
  currency = "GBP",
  disabled,
  onUpdate,
  onRemove,
}) {
  const [quantity, setQuantity] =
    useState(String(item.quantity));

  useEffect(() => {
    setQuantity(String(item.quantity));
  }, [item.quantity]);

  const product =
    item.products || item.product || {};

  const material =
    item.materials || item.material || {};

  const pricing =
    item.pricing || {};

  const options =
    item.selectedOptions ||
    item.configuration?.selectedOptions ||
    [];

  const minimum = Number(
    product.minimum_quantity || 1
  );

  const maximum = Math.min(
    Number(product.maximum_quantity || 10000),
    10000
  );

  const hasArtwork = Boolean(
    item.design_version_id ||
    item.designVersionId
  );

  const validQuantity =
    Number.isInteger(Number(quantity)) &&
    Number(quantity) >= minimum &&
    Number(quantity) <= maximum;

  const changed =
    Number(quantity) !== Number(item.quantity);

  async function updateQuantity() {
    if (!validQuantity || !changed) return;

    try {
      await onUpdate(
        item.id,
        Number(quantity)
      );
    } catch {
      setQuantity(String(item.quantity));
    }
  }

  return (
    <article className="rounded-xl
      border border-line bg-white p-5">

      <div className="flex flex-wrap
        items-start gap-4">

        <div className="flex h-24 w-24
          shrink-0 items-center justify-center
          overflow-hidden rounded-lg
          bg-primary-light">

          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name || "Product"}
              className="h-full w-full
                object-cover"
            />
          ) : (
            <Layers
              size={36}
              className="text-primary"
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-base
            font-semibold text-primary">

            {product.name ||
              item.product_name ||
              "Custom print product"}
          </h3>

          <p className="mt-2
            text-sm text-muted">

            {item.width_mm ?? item.widthMm}
            {" × "}
            {item.height_mm ?? item.heightMm}
            {" mm"}
          </p>

          <p className="mt-1
            text-sm text-muted">

            {material.name ||
              item.material_name ||
              "Selected material"}
          </p>

          {options.map((option, index) => (
            <p
              key={option.optionId || index}
              className="mt-1 text-xs text-muted"
            >
              {option.optionName || "Option"}:
              {" "}
              {option.value || option.label}
            </p>
          ))}

          <div
            className={`mt-3 flex
              items-center gap-2 text-xs ${
                hasArtwork
                  ? "text-accent"
                  : "text-amber-700"
              }`}
          >
            {hasArtwork ? (
              <>
                <CheckCircle2 size={15} />
                Artwork attached
              </>
            ) : (
              <>
                <AlertCircle size={15} />
                Artwork required
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={disabled}
          aria-label="Remove cart item"
          onClick={() => {
            if (
              window.confirm(
                "Remove this product from your cart?"
              )
            ) {
              onRemove(item.id).catch(() => {});
            }
          }}
          className="rounded-lg p-2
            text-muted hover:bg-red-50
            hover:text-danger
            disabled:opacity-40"
        >
          <Trash2 size={18} />
        </button>
      </div>

      <div className="mt-5 flex flex-wrap
        items-center justify-between
        gap-4 border-t border-line pt-4">

        <div>
          <label className="mb-2 block
            text-xs font-medium text-muted">

            Quantity
          </label>

          <div className="flex flex-wrap
            items-center gap-2">

            <div className="flex items-center
              rounded-lg border border-line">

              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={
                  disabled ||
                  Number(quantity) <= minimum
                }
                onClick={() =>
                  setQuantity(
                    String(
                      Math.max(
                        minimum,
                        Number(quantity) - 1
                      )
                    )
                  )
                }
                className="p-3 disabled:opacity-30"
              >
                <Minus size={16} />
              </button>

              <input
                type="number"
                aria-label="Product quantity"
                min={minimum}
                max={maximum}
                value={quantity}
                disabled={disabled}
                onChange={(event) =>
                  setQuantity(event.target.value)
                }
                className="w-20 border-x
                  border-line py-3
                  text-center outline-none"
              />

              <button
                type="button"
                aria-label="Increase quantity"
                disabled={
                  disabled ||
                  Number(quantity) >= maximum
                }
                onClick={() =>
                  setQuantity(
                    String(
                      Math.min(
                        maximum,
                        Number(quantity) + 1
                      )
                    )
                  )
                }
                className="p-3 disabled:opacity-30"
              >
                <Plus size={16} />
              </button>
            </div>

            {changed && (
              <Button
                size="sm"
                variant="outline"
                disabled={
                  disabled || !validQuantity
                }
                onClick={updateQuantity}
              >
                Update
              </Button>
            )}
          </div>

          {!validQuantity && (
            <p className="mt-2
              text-xs text-danger">

              Quantity must be between
              {" "}{minimum} and {maximum}.
            </p>
          )}
        </div>

        <div className="text-right">
          <p className="text-xs text-muted">
            Including VAT
          </p>

          <p className="mt-1 text-xl
            font-bold text-primary">

            {formatCurrency(
              pricing.totalAmount ??
              item.total_amount ??
              0,
              currency
            )}
          </p>

          {Number(pricing.discountPercentage) > 0 && (
            <p className="mt-1
              text-xs text-accent">

              {pricing.discountPercentage}%
              {" "}volume discount
            </p>
          )}
        </div>
      </div>
    </article>
  );
}