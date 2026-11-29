
import { LoaderCircle } from "lucide-react";

const variants = {
  primary:
    "bg-primary text-white hover:bg-primary-dark",

  secondary:
    "bg-primary-light text-primary hover:bg-line",

  outline:
    "border border-primary text-primary hover:bg-primary-light",

  ghost:
    "text-muted hover:bg-primary-light hover:text-primary",

  danger:
    "bg-danger text-white hover:bg-red-700",
};

const sizes = {
  sm: "min-h-9 px-3 text-xs",
  md: "min-h-10 px-4 text-sm",
  lg: "min-h-12 px-6 text-base",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-lg font-medium transition-colors
        disabled:opacity-50
        ${variants[variant] || variants.primary}
        ${sizes[size] || sizes.md}
        ${fullWidth ? "w-full" : ""}
        ${className}
      `}
      {...props}
    >
      {loading && (
        <LoaderCircle
          size={16}
          className="animate-spin"
        />
      )}

      {children}
    </button>
  );
}
