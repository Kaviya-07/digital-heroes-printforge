import {
  useState,
} from "react";

import {
  Link,
  useParams,
  useNavigate,
} from "react-router-dom";

import {
  ArrowLeft,
  Download,
  RotateCcw,
  CreditCard,
  FileCheck,
  FileSpreadsheet,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import OrderStatus from "../../components/account/OrderStatus";
import OrderTimeline from "../../components/account/OrderTimeline";
import OrderSummary from "../../components/checkout/OrderSummary";

import useAccountData from "../../hooks/useAccountData";

import {
  getOrder,
  getOrderTracking,
  reorder,
} from "../../services/checkout.service";

import {
  downloadInvoice,
  redirectToPayment,
} from "../../services/payment.service";

import {
  formatDate,
  extractList,
} from "../../services/account.service";

import {
  formatCurrency,
} from "../../utils/currency";

import {
  getErrorMessage,
  normalizeOrder,
} from "../../utils/checkoutUtils";

export default function OrderDetailsPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(
    async () => {
      const [order, tracking] =
        await Promise.all([
          getOrder(orderId),
          getOrderTracking(orderId),
        ]);

      return {
        order: normalizeOrder(order),
        history:
          extractList(tracking, "history").length
            ? extractList(tracking, "history")
            : extractList(
                tracking,
                "order_status_history"
              ),
      };
    },
    [orderId]
  );

  async function runAction(name, callback) {
    setBusy(name);
    setActionError("");
    setNotice("");

    try {
      await callback();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusy("");
    }
  }

  async function handleInvoice() {
    await runAction("invoice", async () => {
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
    });
  }

  async function handleReorder() {
    await runAction("reorder", async () => {
      const result = await reorder(orderId);

      const skipped = result.skippedItems || [];

      if (skipped.length) {
        setNotice(
          `${skipped.length} item(s) could not be reordered. Review your cart before checkout.`
        );
      } else {
        navigate("/cart");
      }
    });
  }

  if (loading) {
    return <Loader message="Loading order..." />;
  }

  if (error || !data?.order) {
    return (
      <div className="rounded-xl bg-white p-6">
        <p className="text-danger">
          {error || "Order not found."}
        </p>

        <Button
          className="mt-4"
          variant="outline"
          onClick={reload}
        >
          Try again
        </Button>
      </div>
    );
  }

  const order = data.order;

  const items =
    order.order_items || order.items || [];

  const addresses =
    order.order_addresses || order.addresses || [];

  const summary = {
    subtotal: Number(order.subtotal || 0),
    discountAmount: Number(order.discount_amount || 0),
    setupAmount: Number(order.setup_amount || 0),
    minimumOrderAdjustment: Number(
      order.minimum_order_adjustment || 0
    ),
    shippingAmount: Number(order.shipping_amount || 0),
    taxAmount: Number(order.tax_amount || 0),
    totalAmount: Number(order.total_amount || 0),
  };

  const canPay =
    order.status === "order" &&
    ["pending", "processing", "failed"].includes(
      order.payment_status
    );

  return (
    <div className="space-y-6">

      <Link
        to="/account/orders"
        className="inline-flex items-center
          gap-2 text-sm text-accent"
      >
        <ArrowLeft size={16} />
        Back to orders
      </Link>

      <div className="flex flex-wrap
        items-start justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold text-primary">
            {order.order_number}
          </h1>

          <p className="mt-2 text-sm text-muted">
            Placed on {formatDate(order.created_at)}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <OrderStatus status={order.status} />

            <OrderStatus status={order.payment_status} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">

          {canPay && (
            <Button
              loading={busy === "payment"}
              disabled={Boolean(busy)}
              onClick={() =>
                runAction("payment", () =>
                  redirectToPayment(orderId)
                )
              }
            >
              <CreditCard size={17} />
              Pay now
            </Button>
          )}

          {order.payment_status === "paid" && (
            <Button
              variant="outline"
              loading={busy === "invoice"}
              disabled={Boolean(busy)}
              onClick={handleInvoice}
            >
              <Download size={17} />
              Invoice
            </Button>
          )}

          {order.status === "completed" &&
            order.payment_status === "paid" && (
            <Button
              loading={busy === "reorder"}
              disabled={Boolean(busy)}
              onClick={handleReorder}
            >
              <RotateCcw size={17} />
              Reorder
            </Button>
          )}
        </div>
      </div>

      {actionError && (
        <p className="rounded-lg bg-red-50
          p-4 text-danger">

          {actionError}
        </p>
      )}

      {notice && (
        <div className="rounded-lg
          bg-amber-50 p-4 text-amber-800">

          {notice}

          <Link
            to="/cart"
            className="ml-3 underline"
          >
            View cart
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1
        items-start gap-5
        xl:grid-cols-[minmax(0,1fr)_320px]">

        <div className="space-y-5">

          <section className="rounded-xl border
            border-line bg-white p-5">

            <h2 className="text-lg font-semibold text-primary">
              Ordered products
            </h2>

            {items.map((item) => (
              <div
                key={item.id}
                className="mt-4 border-t
                  border-line pt-4"
              >
                <div className="flex justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-primary">
                      {item.product_name}
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                      {item.width_mm} × {item.height_mm} mm
                    </p>

                    <p className="mt-1 text-sm text-muted">
                      {item.material_name}
                    </p>

                    <p className="mt-1 text-sm text-muted">
                      Quantity: {item.quantity}
                    </p>
                  </div>

                  <p className="font-semibold text-primary">
                    {formatCurrency(
                      item.total_amount,
                      order.currency
                    )}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">

                  {item.requires_proof && (
                    <Link
                      to={`/account/proofs/${item.id}`}
                      className="inline-flex items-center
                        gap-2 rounded-lg border
                        border-line px-3 py-2
                        text-xs font-medium text-accent"
                    >
                      <FileCheck size={16} />
                      View artwork proofs
                    </Link>
                  )}

                  {item.supports_variable_data && (
                    <Link
                      to={`/account/variable-data/${item.id}`}
                      className="inline-flex items-center
                        gap-2 rounded-lg border
                        border-line px-3 py-2
                        text-xs font-medium text-accent"
                    >
                      <FileSpreadsheet size={16} />
                      Bulk personalisation
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </section>

          <OrderTimeline
            status={order.status}
            history={data.history}
          />

          <div className="grid grid-cols-1
            gap-4 sm:grid-cols-2">

            {addresses.map((address) => (
              <section
                key={address.id}
                className="rounded-xl border
                  border-line bg-white p-5"
              >
                <h2 className="font-semibold
                  capitalize text-primary">

                  {address.address_type} address
                </h2>

                <div className="mt-3 space-y-1
                  text-sm text-muted">

                  <p>{address.recipient_name}</p>
                  <p>{address.company_name}</p>
                  <p>{address.address_line_1}</p>
                  <p>{address.address_line_2}</p>
                  <p>{address.city}</p>
                  <p>{address.postal_code}</p>
                  <p>{address.country}</p>
                  <p>{address.phone}</p>
                </div>
              </section>
            ))}
          </div>
        </div>

        <OrderSummary
          summary={summary}
          currency={order.currency}
        />
      </div>
    </div>
  );
}