import { useState } from "react";
import { Save } from "lucide-react";

import Button from "../../common/Button";

import {
  generateSlug,
} from "../../../constants/catalogueFields";

const inputClass =
  "w-full rounded-lg border border-line " +
  "bg-white px-3 py-2.5 text-sm " +
  "outline-none focus:border-accent " +
  "disabled:bg-background";

function createInitialValues(fields, defaults, record) {
  return Object.fromEntries(
    fields.map((field) => [
      field.name,
      record?.[field.name] ??
        defaults[field.name] ??
        (field.type === "checkbox" ? false : ""),
    ])
  );
}

export default function CatalogueForm({
  fields,
  defaults,
  record,
  onSave,
  onCancel,
  busy,
  error,
}) {
  const [values, setValues] = useState(() =>
    createInitialValues(fields, defaults, record)
  );

  const [localError, setLocalError] = useState("");

  const [manualSlug, setManualSlug] =
    useState(Boolean(record));

  function updateValue(name, value) {
    setValues((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      if (name === "name" && !manualSlug) {
        updated.slug = generateSlug(value);
      }

      return updated;
    });

    if (name === "slug") {
      setManualSlug(true);
    }

    setLocalError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    setLocalError("");

    const payload = {};

    for (const field of fields) {
      const value = values[field.name];

      if (field.type === "number") {
        if (
          value === "" ||
          !Number.isFinite(Number(value))
        ) {
          setLocalError(
            `${field.label} must be a valid number.`
          );

          return;
        }

        payload[field.name] = Number(value);
      } else if (field.type === "checkbox") {
        payload[field.name] = Boolean(value);
      } else {
        payload[field.name] =
          String(value ?? "").trim();
      }

      if (
        field.required &&
        payload[field.name] === ""
      ) {
        setLocalError(
          `${field.label} is required.`
        );

        return;
      }
    }

    if (
      payload.minimum_quantity !== undefined &&
      payload.maximum_quantity <
        payload.minimum_quantity
    ) {
      setLocalError(
        "Maximum quantity must be greater than or equal to minimum quantity."
      );

      return;
    }

    await onSave(payload);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {(localError || error) && (
        <div
          role="alert"
          className="rounded-lg bg-red-50
            p-3 text-sm text-danger"
        >
          {localError || error}
        </div>
      )}

      <fieldset
        disabled={busy}
        className="grid grid-cols-1
          gap-4 sm:grid-cols-2"
      >
        {fields.map((field) => {
          const id = `catalogue-${field.name}`;

          if (field.type === "checkbox") {
            return (
              <label
                key={field.name}
                className="flex cursor-pointer
                  items-center gap-3 rounded-lg
                  border border-line p-3"
              >
                <input
                  type="checkbox"
                  checked={Boolean(values[field.name])}
                  onChange={(event) =>
                    updateValue(
                      field.name,
                      event.target.checked
                    )
                  }
                  className="h-4 w-4 accent-primary"
                />

                <span className="text-sm">
                  {field.label}
                </span>
              </label>
            );
          }

          return (
            <div
              key={field.name}
              className={
                field.fullWidth
                  ? "sm:col-span-2"
                  : ""
              }
            >
              <label
                htmlFor={id}
                className="mb-1.5 block
                  text-sm font-medium text-primary"
              >
                {field.label}

                {field.required && (
                  <span className="ml-1 text-danger">
                    *
                  </span>
                )}
              </label>

              {field.type === "textarea" ? (
                <textarea
                  id={id}
                  rows={3}
                  value={values[field.name]}
                  required={field.required}
                  maxLength={field.maxLength}
                  onChange={(event) =>
                    updateValue(
                      field.name,
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              ) : field.type === "select" ? (
                <select
                  id={id}
                  required={field.required}
                  value={values[field.name]}
                  onChange={(event) =>
                    updateValue(
                      field.name,
                      event.target.value
                    )
                  }
                  className={inputClass}
                >
                  <option value="">
                    Select {field.label.toLowerCase()}
                  </option>

                  {(field.options || []).map(
                    (option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    )
                  )}
                </select>
              ) : (
                <input
                  id={id}
                  type={field.type || "text"}
                  value={values[field.name]}
                  required={field.required}
                  min={field.min}
                  max={field.max}
                  step={field.step || 1}
                  maxLength={field.maxLength}
                  pattern={field.pattern}
                  onChange={(event) =>
                    updateValue(
                      field.name,
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              )}
            </div>
          );
        })}
      </fieldset>

      <div className="flex justify-end
        gap-3 border-t border-line pt-5">

        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          loading={busy}
          disabled={busy}
        >
          <Save size={17} />
          Save changes
        </Button>
      </div>
    </form>
  );
}