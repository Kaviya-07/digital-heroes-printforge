import {
  TrendingDown,
  CheckCircle2,
} from "lucide-react";

export default function VolumeDiscounts({
  discounts = [],
  quantity,
}) {
  if (!discounts.length) return null;

  const sorted = [...discounts].sort(
    (a, b) =>
      Number(a.minimum_quantity) -
      Number(b.minimum_quantity)
  );

  const eligible = sorted.filter(
    (item) =>
      Number(quantity) >=
      Number(item.minimum_quantity)
  );

  const current =
    eligible[eligible.length - 1];

  const next = sorted.find(
    (item) =>
      Number(item.minimum_quantity) >
      Number(quantity)
  );

  return (
    <div className="rounded-xl border
      border-line bg-white p-5">

      <div className="flex items-center gap-2">
        <TrendingDown
          size={21}
          className="text-accent"
        />

        <h3 className="font-semibold text-ink">
          Volume discounts
        </h3>
      </div>

      <p className="mt-2 text-xs text-muted">
        Order more and save on your printing costs.
      </p>

      <div className="mt-4 space-y-2">
        {sorted.map((item) => {
          const active =
            Number(current?.minimum_quantity) ===
            Number(item.minimum_quantity);

          return (
            <div
              key={item.id || item.minimum_quantity}
              className={`flex items-center
                justify-between rounded-lg
                px-4 py-3 ${
                  active
                    ? "bg-accent-light text-accent"
                    : "bg-background text-muted"
                }`}
            >
              <div className="flex
                items-center gap-2">

                {active && (
                  <CheckCircle2 size={16} />
                )}

                <span className="text-sm">
                  {item.minimum_quantity}+ units
                </span>
              </div>

              <span className="font-semibold">
                {item.discount_percentage}% OFF
              </span>
            </div>
          );
        })}
      </div>

      {next && (
        <p className="mt-4 rounded-lg
          bg-primary-light p-3 text-xs
          leading-relaxed text-primary">

          Add{" "}
          <strong>
            {Number(next.minimum_quantity) -
              Number(quantity || 0)}
          </strong>{" "}
          more units to qualify for{" "}
          <strong>
            {next.discount_percentage}% discount.
          </strong>
        </p>
      )}
    </div>
  );
}