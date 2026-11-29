import { Search, RotateCcw } from "lucide-react";
import Button from "../../common/Button";

const orderStatuses = [
  ["", "All order statuses"],
  ["order", "Order received"],
  ["artwork", "Artwork"],
  ["proof", "Proof approval"],
  ["production", "Production"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
];

const paymentStatuses = [
  ["", "All payment statuses"],
  ["pending", "Pending"],
  ["processing", "Processing"],
  ["paid", "Paid"],
  ["failed", "Failed"],
  ["partially_refunded", "Partially refunded"],
  ["refunded", "Refunded"],
  ["cancelled", "Cancelled"],
];

const inputClass =
  "w-full rounded-lg border border-line " +
  "bg-white px-3 py-2.5 text-sm outline-none " +
  "focus:border-accent";

export default function AdminOrderFilters({
  filters,
  onChange,
  onReset,
}) {
  return (
    <section className="rounded-xl border
      border-line bg-white p-4">

      <div className="grid grid-cols-1
        gap-3 md:grid-cols-2 xl:grid-cols-3">

        <div className="relative">

          <Search
            size={18}
            className="absolute left-3 top-3
              text-muted"
          />

          <input
            type="search"
            aria-label="Search orders"
            placeholder="Order, customer or product..."
            value={filters.search}
            maxLength={100}
            onChange={(event) =>
              onChange("search", event.target.value)
            }
            className={`${inputClass} pl-10`}
          />
        </div>

        <select
          aria-label="Order status"
          value={filters.status}
          onChange={(event) =>
            onChange("status", event.target.value)
          }
          className={inputClass}
        >
          {orderStatuses.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <select
          aria-label="Payment status"
          value={filters.paymentStatus}
          onChange={(event) =>
            onChange(
              "paymentStatus",
              event.target.value
            )
          }
          className={inputClass}
        >
          {paymentStatuses.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <div>
          <label className="mb-1 block
            text-xs text-muted">
            From date
          </label>

          <input
            type="date"
            aria-label="From date"
            value={filters.dateFrom}
            max={filters.dateTo || undefined}
            onChange={(event) =>
              onChange("dateFrom", event.target.value)
            }
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1 block
            text-xs text-muted">
            To date
          </label>

          <input
            type="date"
            aria-label="To date"
            value={filters.dateTo}
            min={filters.dateFrom || undefined}
            onChange={(event) =>
              onChange("dateTo", event.target.value)
            }
            className={inputClass}
          />
        </div>

        <div className="flex items-end">
          <Button
            variant="outline"
            fullWidth
            onClick={onReset}
          >
            <RotateCcw size={16} />
            Reset filters
          </Button>
        </div>
      </div>
    </section>
  );
}