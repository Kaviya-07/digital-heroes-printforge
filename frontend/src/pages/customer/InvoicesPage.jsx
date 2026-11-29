import {
  useState,
} from "react";

import {
  Download,
  Receipt,
} from "lucide-react";

import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
import OrderStatus from "../../components/account/OrderStatus";

import useAccountData from "../../hooks/useAccountData";

import {
  getOrders,
} from "../../services/checkout.service";

import {
  getInvoice,
  downloadInvoice,
} from "../../services/payment.service";

import {
  extractList,
  formatDate,
} from "../../services/account.service";

import {
  formatCurrency,
} from "../../utils/currency";

import {
  getErrorMessage,
} from "../../utils/checkoutUtils";

export default function InvoicesPage() {
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const [selected, setSelected] = useState(null);

  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(
    () => getOrders({ page: 1, limit: 100 })
  );

  const orders = extractList(data, "orders");

  const paidOrders = orders.filter(
    (order) =>
      [
        "paid",
        "refunded",
        "partially_refunded",
      ].includes(order.payment_status)
  );

  async function handleAction(orderId, download) {
    setBusy(orderId);
    setActionError("");

    try {
      if (download) {
        const result = await downloadInvoice(orderId);

        const url = new URL(
          result.signedUrl ||
          result.downloadUrl ||
          result.url
        );

        if (url.protocol !== "https:") {
          throw new Error("Invalid invoice URL.");
        }

        window.location.assign(url.href);
      } else {
        const result = await getInvoice(orderId);

        setSelected(result.invoice || result);
      }
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-primary">
          My invoices
        </h1>

        <p className="mt-2 text-muted">
          View and download your printing invoices.
        </p>
      </div>

      {actionError && (
        <p className="rounded-lg bg-red-50
          p-4 text-danger">

          {actionError}
        </p>
      )}

      {selected && (
        <section className="rounded-xl border
          border-line bg-white p-5">

          <div className="flex justify-between gap-3">
            <h2 className="font-semibold text-primary">
              {selected.invoice_number}
            </h2>

            <button
              onClick={() => setSelected(null)}
              className="text-accent"
            >
              Close
            </button>
          </div>

          <p className="mt-3 text-sm text-muted">
            Issued: {formatDate(selected.issued_at)}
          </p>

          <p className="mt-2 text-sm">
            Net amount:{" "}
            {formatCurrency(
              selected.net_amount,
              selected.currency
            )}
          </p>

          <p className="mt-2 text-sm">
            VAT:{" "}
            {formatCurrency(
              selected.tax_amount,
              selected.currency
            )}
          </p>

          <p className="mt-3 text-2xl font-bold text-primary">
            {formatCurrency(
              selected.total_amount,
              selected.currency
            )}
          </p>
        </section>
      )}

      {loading ? (
        <Loader message="Loading invoices..." />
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
        <div className="space-y-3">

          {paidOrders.map((order) => (
            <article
              key={order.id}
              className="flex flex-wrap
                items-center gap-4 rounded-xl
                border border-line bg-white p-5"
            >
              <div className="flex h-12 w-12
                items-center justify-center
                rounded-lg bg-primary-light">

                <Receipt
                  size={24}
                  className="text-primary"
                />
              </div>

              <div className="min-w-36 flex-1">
                <p className="font-semibold text-primary">
                  {order.order_number}
                </p>

                <p className="mt-1 text-xs text-muted">
                  {formatDate(order.created_at)}
                </p>

                <div className="mt-2">
                  <OrderStatus
                    status={order.payment_status}
                  />
                </div>
              </div>

              <p className="font-semibold text-primary">
                {formatCurrency(
                  order.total_amount,
                  order.currency
                )}
              </p>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    handleAction(order.id, false)
                  }
                >
                  View
                </Button>

                <Button
                  size="sm"
                  loading={busy === order.id}
                  disabled={Boolean(busy)}
                  onClick={() =>
                    handleAction(order.id, true)
                  }
                >
                  <Download size={16} />
                  PDF
                </Button>
              </div>
            </article>
          ))}

          {!paidOrders.length && (
            <div className="rounded-xl border
              border-line bg-white p-10 text-center">

              <Receipt
                size={36}
                className="mx-auto text-muted"
              />

              <p className="mt-4 text-muted">
                Your invoices will appear after payment.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}