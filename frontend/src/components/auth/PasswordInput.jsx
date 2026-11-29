import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({
  label = "Password",
  error,
  hint,
  id,
  ...props
}) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-ink"
      >
        {label}
      </label>

      <div className="relative">
        <input
          {...props}
          id={inputId}
          type={visible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-lg border bg-white
            px-3 py-3 pr-12 text-sm outline-none
            transition focus:ring-2 focus:ring-accent/20
            ${
              error
                ? "border-danger"
                : "border-line focus:border-accent"
            }`}
        />

        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={
            visible ? "Hide password" : "Show password"
          }
          className="absolute right-3 top-1/2
            -translate-y-1/2 text-muted hover:text-primary"
        >
          {visible ? (
            <EyeOff size={18} />
          ) : (
            <Eye size={18} />
          )}
        </button>
      </div>

      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}