import { Link, useParams } from "react-router-dom";

import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";

import useAccountData from
  "../../hooks/useAccountData";

import {
  getAdminCustomer,
} from "../../services/adminSales.service";

import {
  DetailsHeader,
  DetailsPanel,
  DetailField,
  SalesDate,
  SalesStatus,
} from "../../components/admin/sales/SalesDetails";

import {
  formatCurrency,
} from "../../utils/currency";

export default function AdminCustomerDetailsPage() {
  const { customerId } = useParams();

  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(
    () => getAdminCustomer(customerId),
    [customerId]
  );

  if (loading) {
    return (
      <Loader message="Loading customer..." />
    );
  }

  if (error || !data?.customer) {
    return (
      <div className="space-y-4">

        <Link
          to="/admin/customers"
          className="text-accent"
        >
          Back to customers
        </Link>

        <p role="alert" className="text-danger">
          {error || "Customer not found."}
        </p>

        <Button onClick={reload}>
          Retry
        </Button>
      </div>
    );
  }

  const {
    customer,
    orders,
    quotes,
    addresses,
  } = data;

  const stats = [
    ["Total orders", customer.total_orders],
    ["Paid orders", customer.paid_orders],
    ["Total quotations", customer.total_quotes],
    [
      "Paid order value",
      formatCurrency(customer.total_spent),
    ],
  ];

  return (
    <div className="space-y-5">

      <DetailsHeader
        title={customer.full_name || "Customer"}
        description={
          customer.company_name ||
          "Individual customer"
        }
        backTo="/admin/customers"
        backLabel="Back to customers"
        onRefresh={reload}
      />

      <div className="grid grid-cols-2
        gap-3 xl:grid-cols-4">

        {stats.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border
              border-line bg-white p-5"
          >
            <p className="text-sm text-muted">
              {label}
            </p>

            <p className="mt-2 text-2xl
              font-bold text-primary">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1
        gap-5 xl:grid-cols-2">

        <DetailsPanel title="Contact information">

          <DetailField label="Full name">
            {customer.full_name || "—"}
          </DetailField>

          <DetailField label="Email">
            {customer.email || "—"}
          </DetailField>

          <DetailField label="Phone">
            {customer.phone || "—"}
          </DetailField>

          <DetailField label="Company">
            {customer.company_name || "—"}
          </DetailField>

          <DetailField label="Member since">
            <SalesDate
              value={customer.created_at}
            />
          </DetailField>

          <DetailField label="Last order">
            <SalesDate
              value={customer.last_order_at}
            />
          </DetailField>

        </DetailsPanel>

        <DetailsPanel title="Saved addresses">

          {addresses.length === 0 ? (
            <p className="text-sm text-muted">
              No saved addresses.
            </p>
          ) : (
            <div className="grid gap-3
              sm:grid-cols-2">

              {addresses.map((address) => (
                <div
                  key={address.id}
                  className="rounded-lg border
                    border-line p-3 text-sm"
                >
                  <p className="mb-2 font-semibold
                    capitalize text-primary">

                    {address.address_type}
                  </p>

                  <p>{address.recipient_name}</p>
                  <p>{address.company_name}</p>
                  <p>{address.address_line_1}</p>
                  <p>{address.address_line_2}</p>
                  <p>
                    {address.city} {address.postal_code}
                  </p>
                  <p>{address.country}</p>
                  <p>{address.phone}</p>
                </div>
              ))}
            </div>
          )}
        </DetailsPanel>
      </div>

      <DetailsPanel title="Recent order history">

        {orders.length === 0 ? (
          <p className="text-sm text-muted">
            No orders placed.
          </p>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full
              text-left text-sm">

              <thead className="text-muted">

                <tr className="border-b border-line">
                  {[
                    "Order",
                    "Date",
                    "Amount",
                    "Payment",
                    "Status",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="p-3 font-medium"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y
                divide-line">

                {orders.map((order) => (
                  <tr key={order.id}>

                    <td className="p-3">
                      <Link
                        to={`/admin/orders/${order.id}`}
                        className="font-medium text-accent"
                      >
                        {order.order_number}
                      </Link>
                    </td>

                    <td className="p-3">
                      <SalesDate
                        value={order.created_at}
                      />
                    </td>

                    <td className="p-3">
                      {formatCurrency(
                        order.total_amount,
                        order.currency
                      )}
                    </td>

                    <td className="p-3">
                      <SalesStatus
                        status={order.payment_status}
                      />
                    </td>

                    <td className="p-3">
                      <SalesStatus
                        status={order.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {Number(customer.total_orders) > orders.length && (
          <p className="mt-3 text-xs text-muted">
            Showing the latest {orders.length} orders.
          </p>
        )}
      </DetailsPanel>

      <DetailsPanel title="Recent quotation history">

        {quotes.length === 0 ? (
          <p className="text-sm text-muted">
            No quotations available.
          </p>
        ) : (
          <div className="divide-y divide-line">

            {quotes.map((quote) => (
              <div
                key={quote.id}
                className="flex flex-wrap items-center
                  justify-between gap-3 py-3"
              >
                <div>
                  <Link
                    to={`/admin/quotes/${quote.id}`}
                    className="font-semibold text-accent"
                  >
                    {quote.quote_number}
                  </Link>

                  <p className="text-xs text-muted">
                    <SalesDate
                      value={quote.created_at}
                    />
                  </p>
                </div>

                <span className="font-medium">
                  {formatCurrency(
                    quote.total_amount,
                    quote.currency
                  )}
                </span>

                <SalesStatus
                  status={quote.display_status}
                />
              </div>
            ))}
          </div>
        )}

        {Number(customer.total_quotes) > quotes.length && (
          <p className="mt-3 text-xs text-muted">
            Showing the latest {quotes.length} quotations.
          </p>
        )}
      </DetailsPanel>
    </div>
  );
}