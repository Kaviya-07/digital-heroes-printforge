import {
  CheckCircle2,
  Settings2,
} from "lucide-react";

import {
  formatCurrency,
} from "../../utils/currency";

export default function DynamicOptions({
  options,
  selectedOptions,
  onChange,
  errors = {},
  currency = "GBP",
}) {
  if (!options.length) return null;

  return (
    <div className="space-y-6">

      <div className="flex items-center gap-2">
        <Settings2
          size={19}
          className="text-primary"
        />

        <h3 className="font-semibold text-ink">
          Product options
        </h3>
      </div>

      {options.map((option) => {
        const selected = selectedOptions.find(
          (item) =>
            item.optionId === option.id
        );

        const selectedValue =
          selected?.valueId || "";

        return (
          <div
            key={option.id}
            className="space-y-3"
          >
            <label className="block text-sm
              font-medium text-ink">

              {option.name}

              {option.is_required && (
                <span className="ml-1 text-danger">
                  *
                </span>
              )}
            </label>

            {option.input_type === "select" ? (
              <select
                aria-label={option.name}
                value={selectedValue}
                onChange={(event) =>
                  onChange(
                    option.id,
                    event.target.value
                  )
                }
                className="w-full rounded-lg
                  border border-line bg-white
                  px-3 py-3 text-sm outline-none
                  focus:border-accent"
              >
                <option value="">
                  Select {option.name}
                </option>

                {option.values.map((value) => (
                  <option
                    key={value.id}
                    value={value.id}
                  >
                    {value.label}

                    {Number(
                      value.additional_unit_price
                    ) > 0
                      ? ` (+${formatCurrency(
                          value.additional_unit_price,
                          currency
                        )}/unit)`
                      : ""}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-2
                gap-2 sm:grid-cols-3">

                {!option.is_required && (
                  <button
                    type="button"
                    aria-pressed={!selectedValue}
                    onClick={() =>
                      onChange(option.id, "")
                    }
                    className={`rounded-lg border
                      p-3 text-left text-sm ${
                        !selectedValue
                          ? "border-accent bg-accent-light"
                          : "border-line"
                      }`}
                  >
                    None
                  </button>
                )}

                {option.values.map((value) => {
                  const active =
                    selectedValue === value.id;

                  return (
                    <button
                      key={value.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onChange(
                          option.id,
                          value.id
                        )
                      }
                      className={`rounded-lg border
                        p-3 text-left transition ${
                          active
                            ? "border-accent bg-accent-light"
                            : "border-line hover:border-accent"
                        }`}
                    >
                      <div className="flex
                        items-center justify-between
                        gap-1">

                        <span className="text-sm
                          font-medium">

                          {value.label}
                        </span>

                        {active && (
                          <CheckCircle2
                            size={15}
                            className="shrink-0 text-accent"
                          />
                        )}
                      </div>

                      {Number(
                        value.additional_unit_price
                      ) > 0 && (
                        <p className="mt-2 text-xs
                          text-muted">

                          +{formatCurrency(
                            value.additional_unit_price,
                            currency
                          )}/unit
                        </p>
                      )}

                      {Number(
                        value.price_multiplier
                      ) > 1 && (
                        <p className="mt-1 text-xs
                          text-muted">

                          +{Math.round(
                            (
                              Number(
                                value.price_multiplier
                              ) - 1
                            ) * 100
                          )}% price adjustment
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {errors[option.id] && (
              <p className="text-xs text-danger">
                {errors[option.id]}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}