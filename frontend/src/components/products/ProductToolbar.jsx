import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";

export default function ProductToolbar({
  search,
  sort,
  total,
  onSearch,
  onSort,
  onToggleFilters,
}) {
  const [searchText, setSearchText] = useState(search);

  function handleSearch(event) {
    event.preventDefault();
    onSearch(searchText.trim());
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSearch}
        className="flex items-center gap-2
          rounded-xl border border-line bg-white p-2"
      >
        <Search
          size={20}
          className="ml-2 shrink-0 text-muted"
        />

        <input
          type="search"
          aria-label="Search products"
          value={searchText}
          onChange={(event) =>
            setSearchText(event.target.value)
          }
          placeholder="Search stickers, trophies, stamps..."
          className="min-w-0 flex-1 bg-transparent
            px-2 py-2 text-sm outline-none"
        />

        <button
          type="submit"
          className="rounded-lg bg-primary px-4
            py-2.5 text-sm font-medium text-white
            hover:bg-primary-dark"
        >
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center
        justify-between gap-3">

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleFilters}
            className="flex items-center gap-2
              rounded-lg border border-line
              bg-white px-3 py-2 text-sm lg:hidden"
          >
            <SlidersHorizontal size={16} />
            Filters
          </button>

          <p className="text-sm text-muted">
            <span className="font-semibold text-ink">
              {total}
            </span>{" "}
            {total === 1 ? "product" : "products"} found
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="product-sort"
            className="text-xs text-muted"
          >
            Sort by:
          </label>

          <select
            id="product-sort"
            value={sort}
            onChange={(event) =>
              onSort(event.target.value)
            }
            className="rounded-lg border border-line
              bg-white px-3 py-2 text-sm outline-none
              focus:border-accent"
          >
            <option value="featured">Featured</option>
            <option value="name-asc">Name: A–Z</option>
            <option value="name-desc">Name: Z–A</option>
            <option value="quantity">
              Minimum quantity
            </option>
            <option value="production">
              Production time
            </option>
          </select>
        </div>
      </div>
    </div>
  );
}