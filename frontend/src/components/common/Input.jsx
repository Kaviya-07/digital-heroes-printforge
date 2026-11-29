
import { useId } from "react";

export default function Input({
  label,
  error,
  hint,
  required = false,
  icon: Icon,
  className = "",
  id,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="w-full space-y-1.5">

      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-ink"
        >
          {label}

          {required && (
            <span className="ml-1 text-danger">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">

        {Icon && (
          <Icon
            size={17}
            className="
              absolute left-3 top-1/2
              -translate-y-1/2 text-muted
            "
          />
        )}

        <input
          {...props}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? `${inputId}-error`
              : hint
                ? `${inputId}-hint`
                : undefined
          }
          className={`
            min-h-[42px] w-full rounded-lg
            border bg-white px-3 py-2
            text-sm outline-none
            transition-colors
            placeholder:text-gray-400
            focus:border-accent
            focus:ring-2 focus:ring-accent/10
            disabled:bg-gray-100
            ${Icon ? "pl-10" : ""}
            ${error ? "border-danger" : "border-line"}
            ${className}
          `}
        />

      </div>

      {error ? (
        <p
          id={`${inputId}-error`}
          className="text-xs text-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${inputId}-hint`}
          className="text-xs text-muted"
        >
          {hint}
        </p>
      ) : null}

    </div>
  );
}
