import { useEffect, useState } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  RefreshCw,
  Save,
  Package,
  FileCheck,
  UserRound,
  MapPin,
  CreditCard,
  History,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import AdminOrderWorkflow from
  "../../components/admin/orders/AdminOrderWorkflow";

import {
  AdminStatus,
} from "../../components/admin/orders/AdminOrderTable";

import {
  getAdminOrder,
  updateAdminOrderStatus,
  updateAdminOrderNotes,
} from "../../services/admin.service";

import {
  formatCurrency,
} from "../../utils/currency";

function Section({ title, icon: Icon, children }) {
  return (
    <section className="rounded-xl border
      border-line bg-white p-5">

      <div className="mb-4 flex items-center gap-2">

        {Icon && (
          <Icon
            size={20}
            className="text-accent"
          />
        )}

        <h2 className="text-lg
          font-semibold text-primary">

          {title}
        </h2>
      </div>

      {children}
    </section>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-xs text-muted">
        {label}
      </p>

      <p className="mt-1 break-words text-sm
        font-medium text-primary">

        {value ?? "—"}
      </p>
    </div>
  );
}

function Address({ address }) {
  if (!address) {
    return (
      <p className="text-sm text-muted">
        Address not available.
      </p>
    );
  }

  return (
    <div className="space-y-1 text-sm text-muted">

      <p className="font-semibold text-primary">
        {address.recipient_name}
      </p>

      {address.company_name && (
        <p>{address.company_name}</p>
      )}

      <p>{address.address_line_1}</p>

      {address.address_line_2 && (
        <p>{address.address_line_2}</p>
      )}

      <p>
        {[
          address.city,
          address.state,
          address.postal_code,
        ].filter(Boolean).join(", ")}
      </p>

      <p>{address.country}</p>

      <p>{address.email}</p>

      <p>{address.phone}</p>
    </div>
  );
}

function errorMessage(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    "Unable to complete the request."
  );
}

export default function AdminOrderDetailsPage() {
  const { orderId } = useParams();

  return (
    <OrderDetailsWorkspace
      key={orderId}
      orderId={orderId}
    />
  );
}

function OrderDetailsWorkspace({ orderId }) {
  const [order, setOrder] = useState(null);

  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadOrder() {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminOrder(orderId);

        if (active) {
          setOrder(data);
          setNotes(data.internal_notes || "");
        }
      } catch (error) {
        if (active) {
          setError(errorMessage(error));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadOrder();

    return () => {
      active = false;
    };
  }, [orderId, revision]);

  async function handleStatusChange(status, notes) {
    if (busy) return false;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await updateAdminOrderStatus(
        orderId,
        { status, notes }
      );

      setNotice("Order status updated successfully.");

      setRevision((value) => value + 1);

      return true;
    } catch (error) {
      setError(errorMessage(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveNotes() {
    if (busy || order.archived_at) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const updated =
        await updateAdminOrderNotes(
          orderId,
          notes
        );

      setOrder((previous) => ({
        ...previous,
        internal_notes: updated.internal_notes,
      }));

      setNotice("Internal notes saved successfully.");
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <Loader message="Loading order details..." />;
  }

  if (!order) {
    return (
      <div className="space-y-4">

        <Link
          to="/admin/orders"
          className="text-sm text-accent"
        >
          Back to orders
        </Link>

        <p className="rounded-lg bg-red-50
          p-4 text-danger">

          {error || "Order not found."}
        </p>

        <Button
          variant="outline"
          onClick={() =>
            setRevision((value) => value + 1)
          }
        >
          Retry
        </Button>
      </div>
    );
  }

  const customer = order.profiles || {};

  const items = order.order_items || [];

  const addresses = order.order_addresses || [];

  const currency = order.currency || "GBP";

  const billingAddress = addresses.find(
    (address) => address.address_type === "billing"
  );

  const shippingAddress = addresses.find(
    (address) => address.address_type === "shipping"
  );

  const summary = [
    ["Subtotal", order.subtotal],
    ["Discount", -Number(order.discount_amount || 0)],
    ["Setup charges", order.setup_amount],
    [
      "Minimum order adjustment",
      order.minimum_order_adjustment,
    ],
    ["Shipping", order.shipping_amount],
    ["VAT", order.tax_amount],
  ];

  return (
    <div className="space-y-6">

      <Link
        to="/admin/orders"
        className="inline-flex items-center
          gap-2 text-sm font-medium text-accent"
      >
        <ArrowLeft size={17} />
        Back to orders
      </Link>

      <div className="flex flex-wrap
        items-start justify-between gap-4">

        <div>
          <div className="flex flex-wrap
            items-center gap-3">

            <h1 className="text-3xl
              font-bold text-primary">

              {order.order_number}
            </h1>

            <AdminStatus status={order.status} />

            <AdminStatus
              status={order.payment_status}
            />
          </div>

          <p className="mt-2 text-sm text-muted">
            Created on{" "}
            {new Date(
              order.created_at
            ).toLocaleString("en-GB")}
          </p>
        </div>

        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            if (
              notes !== (order.internal_notes || "") &&
              !window.confirm("Discard unsaved notes?")
            ) return;

            setRevision((value) => value + 1);
          }}
        >
          <RefreshCw size={17} />
          Refresh
        </Button>
      </div>

      {order.archived_at && (
        <p className="rounded-lg bg-amber-50
          p-4 text-sm text-amber-800">

          This order has been archived.
          Administrative changes are disabled.
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-accent-light
            p-4 text-sm text-accent"
        >
          {notice}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50
            p-4 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <AdminOrderWorkflow
        order={order}
        onStatusChange={handleStatusChange}
        busy={busy}
      />

      <div className="grid grid-cols-1
        items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">

        <div className="min-w-0 space-y-5">

          <Section title="Order items" icon={Package}>

            <div className="divide-y divide-line">

              {items.map((item) => (
                <div
                  key={item.id}
                  className="py-5 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-wrap
                    items-start justify-between gap-3">

                    <div>
                      <h3 className="font-semibold text-primary">
                        {item.product_name}
                      </h3>

                      <p className="mt-1 text-xs text-muted">
                        {item.product_code}
                      </p>
                    </div>

                    <p className="font-semibold text-primary">
                      {formatCurrency(
                        item.total_amount,
                        currency
                      )}
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-2
                    gap-4 sm:grid-cols-4">

                    <Detail
                      label="Quantity"
                      value={item.quantity}
                    />

                    <Detail
                      label="Dimensions"
                      value={`${item.width_mm} × ${item.height_mm} mm`}
                    />

                    <Detail
                      label="Material"
                      value={item.material_name}
                    />

                    <Detail
                      label="Unit price"
                      value={formatCurrency(
                        item.unit_price,
                        currency,
                        4
                      )}
                    />
                  </div>

                  {item.customer_notes && (
                    <p className="mt-3 rounded-lg
                      bg-background p-3 text-sm">

                      Customer notes: {item.customer_notes}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap
                    items-center gap-3">

                    {item.requires_proof && (
                      <>
                        <AdminStatus
                          status={item.proofStatus || (item.proofApproved ? "approved" : "pending")}
                        />

                        <Link
                          to={`/admin/proofs/${item.id}`}
                          className="inline-flex
                            items-center gap-2
                            text-sm font-medium text-accent"
                        >
                          <FileCheck size={16} />
                          Inspect artwork
                        </Link>
                      </>
                    )}

                    {item.requires_proof && item.latestProofVersion && (
                      <span className="text-xs text-muted">
                        Latest proof v{item.latestProofVersion}
                        {item.latestProofReview?.reviewed_at
                          ? ` · reviewed ${new Date(item.latestProofReview.reviewed_at).toLocaleDateString("en-GB")}`
                          : " · awaiting customer review"}
                      </span>
                    )}

                    {item.productionRequirements?.variableDataRequired && (
                      <AdminStatus
                        status={item.productionRequirements.variableDataValidated ? "approved" : "pending"}
                      />
                    )}

                    {item.supports_variable_data && (
                      <Link
                        to={`/admin/variable-data?orderItemId=${item.id}`}
                        className="text-sm font-medium text-accent"
                      >
                        Variable data
                      </Link>
                    )}

                    {item.variableDataJobs?.[0] && (
                      <Link
                        to={`/admin/variable-data/${item.variableDataJobs[0].id}`}
                        className="text-sm font-medium text-accent"
                      >
                        View latest CSV batch
                      </Link>
                    )}

                    <span className="text-xs text-muted">
                      Production eligibility: {item.productionEligible ? "Ready" : Object.entries(item.productionRequirements || {}).filter(([, ready]) => !ready).map(([key]) => key.replaceAll(/([A-Z])/g, " $1").toLowerCase()).join(", ") || "requirements pending"}
                    </span>

                    {item.productionJobs?.map((job) => (
                      <Link
                        key={job.id}
                        to={`/admin/production/${job.id}`}
                        className="rounded bg-background px-2 py-1 text-xs font-medium text-accent"
                      >
                        {job.status} · {job.processed_units ?? 0}/{job.total_units ?? item.quantity}
                      </Link>
                    ))}

                    {item.productionEligible && (
                      <Link
                        to={`/admin/production?orderItemId=${item.id}`}
                        className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white"
                      >
                        Create production job
                      </Link>
                    )}

                    <Link
                      to={`/admin/production?orderItemId=${item.id}`}
                      className="text-sm font-medium text-accent"
                    >
                      Production jobs
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <div className="grid grid-cols-1
            gap-5 md:grid-cols-2">

            <Section
              title="Billing address"
              icon={MapPin}
            >
              <Address address={billingAddress} />
            </Section>

            <Section
              title="Shipping address"
              icon={MapPin}
            >
              <Address address={shippingAddress} />
            </Section>
          </div>

          <Section title="Order history" icon={History}>

            {(order.history || []).length === 0 ? (
              <p className="text-sm text-muted">
                No status history available.
              </p>
            ) : (
              <div className="space-y-4">

                {order.history.map((entry) => (
                  <div
                    key={entry.id}
                    className="border-l-2
                      border-accent pl-4"
                  >
                    <p className="text-sm
                      font-semibold capitalize
                      text-primary">

                      {entry.previous_status
                        ? `${entry.previous_status} → `
                        : ""}

                      {entry.new_status}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {new Date(
                        entry.created_at
                      ).toLocaleString("en-GB")}
                    </p>

                    {entry.notes && (
                      <p className="mt-2
                        whitespace-pre-wrap
                        text-sm text-muted">

                        {entry.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>

        <div className="space-y-5">

          <Section
            title="Customer information"
            icon={UserRound}
          >
            <div className="space-y-4">

              <Detail
                label="Customer name"
                value={customer.full_name}
              />

              <Detail
                label="Company"
                value={customer.company_name}
              />

              <Detail
                label="Email"
                value={billingAddress?.email}
              />

              <Detail
                label="Phone"
                value={
                  customer.phone ||
                  billingAddress?.phone
                }
              />
            </div>
          </Section>

          <Section
            title="Order summary"
            icon={CreditCard}
          >
            <div className="space-y-3">

              {summary.map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between
                    gap-3 text-sm"
                >
                  <span className="text-muted">
                    {label}
                  </span>

                  <span className="font-medium">
                    {formatCurrency(
                      value || 0,
                      currency
                    )}
                  </span>
                </div>
              ))}

              <div className="flex justify-between
                border-t border-line pt-4
                text-lg font-bold text-primary">

                <span>Total</span>

                <span>
                  {formatCurrency(
                    order.total_amount,
                    currency
                  )}
                </span>
              </div>
            </div>
          </Section>

          <Section
            title="Payment records"
            icon={CreditCard}
          >
            {(order.payments || []).length === 0 ? (
              <p className="text-sm text-muted">
                No payment records available.
              </p>
            ) : (
              <div className="space-y-3">

                {order.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="rounded-lg
                      bg-background p-3"
                  >
                    <div className="flex
                      items-center justify-between">

                      <p className="font-medium capitalize">
                        {payment.provider}
                      </p>

                      <AdminStatus
                        status={payment.status}
                      />
                    </div>

                    <p className="mt-2 text-sm">
                      {formatCurrency(
                        payment.amount,
                        payment.currency
                      )}
                    </p>

                    {Number(payment.refunded_amount) > 0 && (
                      <p className="mt-1 text-xs text-muted">
                        Refunded:{" "}
                        {formatCurrency(
                          payment.refunded_amount,
                          payment.currency
                        )}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Internal notes">

            <p className="mb-3 text-xs text-muted">
              Visible only to administrators.
            </p>

            <textarea
              rows={5}
              maxLength={5000}
              value={notes}
              disabled={
                busy || Boolean(order.archived_at)
              }
              onChange={(event) =>
                setNotes(event.target.value)
              }
              placeholder="Add internal order notes..."
              className="w-full rounded-lg
                border border-line p-3
                text-sm outline-none
                focus:border-accent"
            />

            <p className="mt-1 text-right
              text-xs text-muted">

              {notes.length}/5000
            </p>

            <Button
              fullWidth
              className="mt-3"
              loading={busy}
              disabled={
                busy ||
                Boolean(order.archived_at) ||
                notes === (order.internal_notes || "")
              }
              onClick={saveNotes}
            >
              <Save size={17} />
              Save notes
            </Button>
          </Section>
        </div>
      </div>
    </div>
  );
}
