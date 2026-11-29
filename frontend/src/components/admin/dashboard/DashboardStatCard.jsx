export default function DashboardStatCard({
  title,
  value,
  icon: Icon,
  description,
  tone = "green",
}) {
  const tones = {
    green: "bg-accent-light text-accent",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    purple: "bg-purple-50 text-purple-700",
  };

  return (
    <div className="rounded-xl border
      border-line bg-white p-5
      transition-shadow hover:shadow-sm">

      <div className="flex items-start
        justify-between gap-3">

        <div>
          <p className="text-sm font-medium text-muted">
            {title}
          </p>

          <p className="mt-3 text-2xl
            font-bold tracking-tight
            text-primary lg:text-3xl">

            {value}
          </p>
        </div>

        {Icon && (
          <div
            className={`flex h-11 w-11
              shrink-0 items-center
              justify-center rounded-xl ${
                tones[tone] || tones.green
              }`}
          >
            <Icon size={21} />
          </div>
        )}
      </div>

      {description && (
        <p className="mt-3 text-xs text-muted">
          {description}
        </p>
      )}
    </div>
  );
}