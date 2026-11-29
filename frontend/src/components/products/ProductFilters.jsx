import { SlidersHorizontal, RotateCcw } from "lucide-react";

export default function ProductFilters({
  divisions = [],
  categories = [],
  filters,
  onChange,
  onReset,
}) {
  return (
    <aside className="rounded-xl border border-line
      bg-white p-5">

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            size={18}
            className="text-primary"
          />

          <h2 className="font-semibold text-ink">
            Filters
          </h2>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1
            text-xs text-accent hover:underline"
        >
          <RotateCcw size={13} />
          Reset
        </button>
      </div>

      <div className="mt-5 border-t border-line pt-5">
        <h3 className="mb-4 text-xs font-semibold
          uppercase tracking-wider text-muted">
          Product divisions
        </h3>

        <div className="space-y-3">
          <label className="flex cursor-pointer
            items-center gap-3 text-sm">

            <input
              type="radio"
              name="division"
              checked={!filters.division}
              onChange={() =>
                onChange({
                  division: "",
                  category: "",
                })
              }
              className="h-4 w-4 accent-primary"
            />

            <span>All products</span>
          </label>

          {divisions.map((division) => (
            <label
              key={division.id}
              className="flex cursor-pointer
                items-center gap-3 text-sm"
            >
              <input
                type="radio"
                name="division"
                checked={
                  filters.division === division.slug
                }
                onChange={() =>
                  onChange({
                    division: division.slug,
                    category: "",
                  })
                }
                className="h-4 w-4 accent-primary"
              />

              <span
                className={
                  filters.division === division.slug
                    ? "font-medium text-accent"
                    : "text-muted"
                }
              >
                {division.name}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <h3 className="mb-3 text-xs font-semibold
          uppercase tracking-wider text-muted">
          Category
        </h3>

        <select
          aria-label="Product category"
          value={filters.category}
          onChange={(event) =>
            onChange({
              category: event.target.value,
            })
          }
          className="w-full rounded-lg border
            border-line bg-white px-3 py-3
            text-sm outline-none focus:border-accent"
        >
          <option value="">All categories</option>

          {categories.map((category) => (
            <option
              key={category.id}
              value={category.slug}
            >
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <h3 className="mb-3 text-xs font-semibold
          uppercase tracking-wider text-muted">
          Product selection
        </h3>

        <label className="flex cursor-pointer
          items-center gap-3 text-sm">

          <input
            type="checkbox"
            checked={filters.featured === "true"}
            onChange={(event) =>
              onChange({
                featured: event.target.checked
                  ? "true"
                  : "",
              })
            }
            className="h-4 w-4 accent-primary"
          />

          Featured products only
        </label>
      </div>

      <div className="mt-6 rounded-lg bg-primary-light p-4">
        <p className="text-sm font-semibold text-primary">
          Need a custom solution?
        </p>

        <p className="mt-2 text-xs leading-relaxed text-muted">
          Contact our team for specialist printing
          requirements and bulk orders.
        </p>

        <a
          href="/contact"
          className="mt-3 inline-block text-xs
            font-semibold text-accent hover:underline"
        >
          Contact our team
        </a>
      </div>
    </aside>
  );
}