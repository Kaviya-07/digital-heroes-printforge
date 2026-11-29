
export default function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  centered = false,
}) {
  return (
    <div
      className={`
        mb-7
        ${
          centered
            ? "mx-auto max-w-2xl text-center"
            : "flex flex-wrap items-end justify-between gap-4"
        }
      `}
    >

      <div>

        {eyebrow && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-accent">
            {eyebrow}
          </p>
        )}

        <h2 className="text-2xl font-bold tracking-tight text-primary md:text-3xl">
          {title}
        </h2>

        {description && (
          <p className="mt-2 text-sm leading-6 text-muted">
            {description}
          </p>
        )}

      </div>

      {action}

    </div>
  );
}
