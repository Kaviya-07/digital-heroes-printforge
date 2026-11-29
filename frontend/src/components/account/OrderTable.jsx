import {
  Link,
} from "react-router-dom";

import {
  ChevronRight,
  Package,
} from "lucide-react";

import OrderStatus from "./OrderStatus";

import {
  formatDate,
} from "../../services/account.service";

import {
  formatCurrency,
} from "../../utils/currency";

export default function OrderTable({
  orders = [],
}) {
  if (!orders.length) {
    return (
      <div className="rounded-xl border
        border-line bg-white p-10 text-center">

        <Package
          size={36}
          className="mx-auto text-muted"
        />

        <h3 className="mt-4 font-semibold text-primary">
          No orders found
        </h3>

        <p className="mt-2 text-sm text-muted">
          Your printing orders will appear here.
        </p>

        <Link
          to="/products"
          className="mt-4 inline-block
            font-medium text-accent"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl
      border border-line bg-white">

      <table className="w-full min-w-[680px]
        text-left text-sm">

        <thead className="border-b border-line
          bg-background text-xs text-muted">

          <tr>
            <th className="px-4 py-4">Order</th>
            <th className="px-4 py-4">Date</th>
            <th className="px-4 py-4">Total</th>
            <th className="px-4 py-4">Payment</th>
            <th className="px-4 py-4">Status</th>
            <th className="px-4 py-4">Action</th>
          </tr>
        </thead>

        <tbody>
          {orders.map((order) => (
            <tr
              key={order.id}
              className="border-b border-line
                last:border-0 hover:bg-background/50"
            >
              <td className="px-4 py-4
                font-semibold text-primary">

                {order.order_number}
              </td>

              <td className="px-4 py-4 text-muted">
                {formatDate(order.created_at)}
              </td>

              <td className="px-4 py-4 font-medium">
                {formatCurrency(
                  order.total_amount,
                  order.currency || "GBP"
                )}
              </td>

              <td className="px-4 py-4">
                <OrderStatus
                  status={order.payment_status}
                />
              </td>

              <td className="px-4 py-4">
                <OrderStatus status={order.status} />
              </td>

              <td className="px-4 py-4">
                <Link
                  to={`/account/orders/${order.id}`}
                  className="inline-flex items-center
                    gap-1 font-medium text-accent"
                >
                  View
                  <ChevronRight size={15} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}