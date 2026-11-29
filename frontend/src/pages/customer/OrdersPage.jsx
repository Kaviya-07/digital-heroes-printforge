import {
  useState,
} from "react";

import {
  useSearchParams,
} from "react-router-dom";

import {
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
import OrderTable from "../../components/account/OrderTable";

import useAccountData from "../../hooks/useAccountData";

import {
  getOrders,
} from "../../services/checkout.service";

import {
  extractList,
} from "../../services/account.service";

const statuses = [
  ["", "All statuses"],
  ["order", "Order received"],
  ["artwork", "Artwork review"],
  ["proof", "Proof stage"],
  ["production", "In production"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
];

export default function OrdersPage() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const status = searchParams.get("status") || "";

  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(
    () =>
      getOrders({
        page,
        limit: 10,
        ...(status ? { status } : {}),
      }),
    [page, status]
  );

  const orders = extractList(data, "orders");

  const filtered = orders.filter((order) =>
    String(order.order_number || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalPages =
    data?.pagination?.totalPages ??
    data?.pagination?.total_pages;

  const hasNext =
    totalPages != null
      ? page < totalPages
      : orders.length === 10;

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-primary">
          My orders
        </h1>

        <p className="mt-2 text-muted">
          View your order history and track progress.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">

        <div className="flex min-w-48 flex-1
          items-center gap-3 rounded-lg
          border border-line bg-white px-4">

          <Search size={18} className="text-muted" />

          <input
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search current page..."
            className="w-full bg-transparent
              py-3 text-sm outline-none"
          />
        </div>

        <select
          value={status}
          onChange={(event) => {
            const value = event.target.value;

            setPage(1);

            setSearchParams(
              value ? { status: value } : {}
            );
          }}
          className="rounded-lg border
            border-line bg-white px-4 py-3"
        >
          {statuses.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Loader message="Loading orders..." />
      ) : error ? (
        <div className="rounded-lg bg-red-50 p-4">
          <p className="text-danger">{error}</p>

          <button
            onClick={reload}
            className="mt-2 text-accent underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <OrderTable orders={filtered} />

          <div className="flex items-center
            justify-between">

            <p className="text-sm text-muted">
              Page {page}
            </p>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() =>
                  setPage((value) => value - 1)
                }
              >
                <ChevronLeft size={16} />
                Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={!hasNext}
                onClick={() =>
                  setPage((value) => value + 1)
                }
              >
                Next
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}