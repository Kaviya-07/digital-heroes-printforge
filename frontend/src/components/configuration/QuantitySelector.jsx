import {
  Minus,
  Plus,
  Package,
} from "lucide-react";

export default function QuantitySelector({
  value,
  minimum,
  maximum,
  onChange,
  error,
}) {
  const quantity = Number(value) || minimum;

  const presets = [
    minimum,
    10,
    25,
    50,
    100,
    250,
    500,
    1000,
  ]
    .filter(
      (item) =>
        item >= minimum && item <= maximum
    )
    .filter(
      (item, index, array) =>
        array.indexOf(item) === index
    )
    .sort((a, b) => a - b);

  function changeQuantity(amount) {
    onChange(
      Math.min(
        maximum,
        Math.max(minimum, quantity + amount)
      )
    );
  }

  return (
    <div className="space-y-4">

      <div className="flex items-center gap-2">
        <Package
          size={19}
          className="text-primary"
        />

        <h3 className="font-semibold text-ink">
          Quantity
        </h3>
      </div>

      <div className="flex items-center
        overflow-hidden rounded-lg
        border border-line">

        <button
          type="button"
          aria-label="Decrease quantity"
          disabled={quantity <= minimum}
          onClick={() => changeQuantity(-1)}
          className="flex h-12 w-12 items-center
            justify-center border-r border-line
            bg-background hover:bg-primary-light
            disabled:opacity-40"
        >
          <Minus size={18} />
        </button>

        <input
          type="number"
          aria-label="Order quantity"
          min={minimum}
          max={maximum}
          step="1"
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className="h-12 min-w-0 flex-1
            bg-white text-center font-semibold
            outline-none"
        />

        <button
          type="button"
          aria-label="Increase quantity"
          disabled={quantity >= maximum}
          onClick={() => changeQuantity(1)}
          className="flex h-12 w-12 items-center
            justify-center border-l border-line
            bg-background hover:bg-primary-light
            disabled:opacity-40"
        >
          <Plus size={18} />
        </button>
      </div>

      <p className="text-xs text-muted">
        Minimum: {minimum} units · Maximum: {maximum} units
      </p>

      <div className="flex flex-wrap gap-2">
        {presets.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={Number(value) === item}
            onClick={() => onChange(item)}
            className={`rounded-lg border
              px-4 py-2 text-sm transition ${
                Number(value) === item
                  ? "border-accent bg-accent-light text-accent"
                  : "border-line text-muted hover:border-accent"
              }`}
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}