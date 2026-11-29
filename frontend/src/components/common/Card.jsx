
export default function Card({
  children,
  title,
  subtitle,
  action,
  className = "",
}) {
  return (
    <section
      className={`
        rounded-xl border border-line
        bg-white p-5 shadow-sm
        ${className}
      `}
    >

      {(title || subtitle || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">

          <div>
            {title && (
              <h2 className="text-base font-semibold">
                {title}
              </h2>
            )}

            {subtitle && (
              <p className="mt-1 text-xs text-muted">
                {subtitle}
              </p>
            )}
          </div>

          {action}

        </div>
      )}

      {children}

    </section>
  );
}
