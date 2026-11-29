import { Link } from "react-router-dom";

import {
  ArrowUpRight,
  ShoppingBag,
} from "lucide-react";

import {
  formatCurrency,
} from "../../../utils/currency";

const statusStyles = {
  order: "bg-slate-100 text-slate-700",
  artwork: "bg-purple-50 text-purple-700",
  proof: "bg-amber-50 text-amber-700",
  production: "bg-blue-50 text-blue-700",
  completed: "bg-accent-light text-accent",
  cancelled: "bg-red-50 text-danger",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

export default function RecentOrders({
  orders = [],
}) {
  return (
    <section className="overflow-hidden rounded-xl
      border border-line bg-white">

      <div className="flex flex-wrap
        items-center justify-between gap-3 p-5">

        <div>
          <h2 className="text-lg font-semibold text-primary">
            Recent orders
          </h2>

          <p className="mt-1 text-sm text-muted">
            Latest customer orders
          </p>
        </div>

        <Link
          to="/admin/orders"
          className="inline-flex items-center
            gap-1 text-sm font-medium text-accent"
        >
          View all orders
          <ArrowUpRight size={15} />
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="border-t
          border-line py-12 text-center">

          <ShoppingBag
            size={36}
            className="mx-auto text-muted"
          />

          <p className="mt-3 text-sm text-muted">
            No orders have been placed yet.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">

          <table className="w-full
            whitespace-nowrap text-left text-sm">

            <thead className="border-y
              border-line bg-background
              text-xs text-muted">

              <tr>
                {[
                  "Order number",
                  "Customer",
                  "Date",
                  "Amount",
                  "Payment",
                  "Status",
                  "Action",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-5 py-3 font-medium"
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
                  <td className="px-5 py-4
                    font-semibold text-primary">

                    {order.order_number}
                  </td>

                  <td className="px-5 py-4">
                    {order.customer_name || "Customer"}
                  </td>

                  <td className="px-5 py-4 text-muted">
                    {formatDate(order.created_at)}
                  </td>

                  <td className="px-5 py-4 font-medium">
                    {formatCurrency(
                      order.total_amount,
                      order.currency || "GBP"
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`text-xs
                        font-medium capitalize ${
                          order.payment_status === "paid"
                            ? "text-accent"
                            : "text-amber-700"
                        }`}
                    >
                      {String(
                        order.payment_status || "pending"
                      ).replaceAll("_", " ")}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-md px-2
                        py-1 text-xs font-medium
                        capitalize ${
                          statusStyles[order.status] ||
                          "bg-background text-muted"
                        }`}
                    >
                      {order.status}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="font-medium text-accent"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}