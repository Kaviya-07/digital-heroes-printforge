export default function ColumnMapping({
  placeholders,
  headers,
  mapping,
  onChange,
  disabled,
}) {
  return (
    <section className="rounded-xl border
      border-line bg-white p-5">

      <h2 className="text-lg font-semibold text-primary">
        Map CSV columns
      </h2>

      <p className="mt-1 text-sm text-muted">
        Match each artwork field with the corresponding
        column in your CSV file.
      </p>

      <div className="mt-5 divide-y divide-line">

        {placeholders.map((field) => (
          <div
            key={field.field_key}
            className="grid grid-cols-1 items-center
              gap-3 py-4 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor={`mapping-${field.field_key}`}
                className="font-medium text-primary"
              >
                {field.field_label || field.field_key}

                {field.is_required && (
                  <span className="ml-1 text-danger">
                    *
                  </span>
                )}
              </label>

              <p className="mt-1 text-xs text-muted">
                {field.field_type || "text"}

                {field.maximum_length
                  ? ` · Max ${field.maximum_length} characters`
                  : ""}
              </p>

              {field.default_value && (
                <p className="mt-1 text-xs text-muted">
                  Default: {field.default_value}
                </p>
              )}
            </div>

            <select
              id={`mapping-${field.field_key}`}
              value={mapping[field.field_key] || ""}
              disabled={disabled}
              onChange={(event) =>
                onChange(
                  field.field_key,
                  event.target.value
                )
              }
              className="w-full rounded-lg border
                border-line bg-white p-3
                text-sm outline-none
                focus:border-accent"
            >
              <option value="">
                Select CSV column
              </option>

              {headers.map((header) => (
                <option key={header} value={header}>
                  {header}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </section>
  );
}