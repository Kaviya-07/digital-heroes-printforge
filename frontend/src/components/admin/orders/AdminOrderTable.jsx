import { Link } from "react-router-dom";

import {
  Eye,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import Button from "../../common/Button";

import {
  formatCurrency,
} from "../../../utils/currency";

const statusStyles = {
  order: "bg-slate-100 text-slate-700",
  artwork: "bg-purple-50 text-purple-700",
  proof: "bg-amber-50 text-amber-700",
  approved: "bg-accent-light text-accent",
  pending_approval: "bg-amber-50 text-amber-700",
  changes_requested: "bg-orange-50 text-orange-700",
  awaiting_artwork: "bg-slate-100 text-slate-700",
  not_required: "bg-background text-muted",
  production: "bg-blue-50 text-blue-700",
  completed: "bg-accent-light text-accent",
  cancelled: "bg-red-50 text-danger",
  paid: "bg-accent-light text-accent",
  pending: "bg-amber-50 text-amber-700",
  processing: "bg-blue-50 text-blue-700",
  failed: "bg-red-50 text-danger",
  refunded: "bg-slate-100 text-slate-700",
};

export function AdminStatus({ status }) {
  return (
    <span
      className={`inline-flex rounded-md
        px-2.5 py-1 text-xs font-medium
        capitalize ${
          statusStyles[status] ||
          "bg-background text-muted"
        }`}
    >
      {String(status || "unknown")
        .replaceAll("_", " ")}
    </span>
  );
}

export default function AdminOrderTable({
  orders = [],
  page,
  limit,
  total,
  onPageChange,
  loading,
}) {
  const totalPages = Math.max(
    1,
    Math.ceil(total / limit)
  );

  return (
    <section className="overflow-hidden
      rounded-xl border border-line bg-white">

      {orders.length === 0 ? (
        <div className="py-16 text-center">
          <ShoppingBag
            size={38}
            className="mx-auto text-muted"
          />

          <h3 className="mt-4 font-semibold text-primary">
            No orders found
          </h3>

          <p className="mt-2 text-sm text-muted">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">

          <table className="w-full whitespace-nowrap
            text-left text-sm">

            <thead className="bg-background
              text-xs text-muted">

              <tr>
                {[
                  "Order",
                  "Customer",
                  "Date",
                  "Items",
                  "Amount",
                  "Payment",
                  "Status",
                  "Action",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-4 py-4 font-medium"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-line">

              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-background"
                >
                  <td className="px-4 py-4
                    font-semibold text-primary">

                    {order.order_number}
                  </td>

                  <td className="px-4 py-4">

                    <p className="font-medium">
                      {order.customer_name || "Customer"}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {order.company_name || ""}
                    </p>
                  </td>

                  <td className="px-4 py-4 text-muted">
                    {new Date(
                      order.created_at
                    ).toLocaleDateString("en-GB")}
                  </td>

                  <td className="px-4 py-4">
                    {order.item_count}
                  </td>

                  <td className="px-4 py-4 font-medium">
                    {formatCurrency(
                      order.total_amount,
                      order.currency
                    )}
                  </td>

                  <td className="px-4 py-4">
                    <AdminStatus
                      status={order.payment_status}
                    />
                  </td>

                  <td className="px-4 py-4">
                    <AdminStatus status={order.status} />
                  </td>

                  <td className="px-4 py-4">

                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="inline-flex items-center
                        gap-2 font-medium text-accent"
                    >
                      <Eye size={17} />
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center
        justify-between gap-3 border-t
        border-line p-4">

        <p className="text-xs text-muted">
          {total === 0
            ? "0 orders"
            : `Showing ${(page - 1) * limit + 1}–${Math.min(
                page * limit,
                total
              )} of ${total} orders`}
        </p>

        <div className="flex items-center gap-2">

          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft size={16} />
          </Button>

          <span className="text-sm text-muted">
            {page} / {totalPages}
          </span>

          <Button
            size="sm"
            variant="outline"
            disabled={
              page >= totalPages || loading
            }
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </section>
  );
}
