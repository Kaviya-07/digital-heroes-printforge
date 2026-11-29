import { useState } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  Package,
  AlertTriangle,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import useAccountData from
  "../../hooks/useAccountData";

import {
  getAdminQuote,
  cancelAdminQuote,
} from "../../services/adminSales.service";

import {
  DetailsHeader,
  DetailsPanel,
  DetailField,
  SalesDate,
  SalesStatus,
  SalesMoneySummary,
} from "../../components/admin/sales/SalesDetails";

import {
  formatCurrency,
} from "../../utils/currency";

export default function AdminQuoteDetailsPage() {
  const { quoteId } = useParams();

  return (
    <QuoteWorkspace
      key={quoteId}
      quoteId={quoteId}
    />
  );
}

function QuoteWorkspace({ quoteId }) {
  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(
    () => getAdminQuote(quoteId),
    [quoteId]
  );

  const [showCancel, setShowCancel] =
    useState(false);

  const [reason, setReason] = useState("");

  const [saving, setSaving] = useState(false);

  const [actionError, setActionError] =
    useState("");

  const [notice, setNotice] = useState("");

  async function handleCancel(event) {
    event.preventDefault();

    if (saving || reason.trim().length < 5) {
      return;
    }

    setSaving(true);
    setActionError("");

    try {
      await cancelAdminQuote(
        quoteId,
        reason.trim()
      );

      setNotice(
        "Quotation cancelled successfully."
      );

      setShowCancel(false);
      setReason("");

      reload();
    } catch (error) {
      setActionError(
        error.response?.data?.message ||
        "Unable to cancel quotation."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Loader message="Loading quotation..." />
    );
  }

  if (error || !data?.quote) {
    return (
      <div className="space-y-4">

        <Link
          to="/admin/quotes"
          className="text-accent"
        >
          Back to quotations
        </Link>

        <p role="alert" className="text-danger">
          {error || "Quotation not found."}
        </p>

        <Button onClick={reload}>
          Retry
        </Button>
      </div>
    );
  }

  const { quote, items } = data;

  const canCancel =
    ["draft", "issued"].includes(quote.status) &&
    !quote.order_id;

  return (
    <div className="space-y-5">

      <DetailsHeader
        title={quote.quote_number}
        description="Quotation details and pricing snapshot"
        backTo="/admin/quotes"
        backLabel="Back to quotations"
        onRefresh={reload}
      />

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-accent-light
            p-4 text-accent"
        >
          {notice}
        </p>
      )}

      <div className="grid grid-cols-1
        gap-5 xl:grid-cols-3">

        <div className="space-y-5 xl:col-span-2">

          <DetailsPanel title="Quotation information">

            <DetailField label="Quotation number">
              {quote.quote_number}
            </DetailField>

            <DetailField label="Customer">
              <Link
                to={`/admin/customers/${quote.user_id}`}
                className="text-accent"
              >
                {quote.customer_name || "View customer"}
              </Link>
            </DetailField>

            <DetailField label="Company">
              {quote.company_name || "—"}
            </DetailField>

            <DetailField label="Created">
              <SalesDate value={quote.created_at} />
            </DetailField>

            <DetailField label="Valid until">
              <SalesDate value={quote.valid_until} />
            </DetailField>

            <DetailField label="Status">
              <SalesStatus
                status={quote.display_status}
              />
            </DetailField>

            <DetailField label="Associated order">

              {quote.order_id ? (
                <Link
                  to={`/admin/orders/${quote.order_id}`}
                  className="text-accent"
                >
                  {quote.order_number}
                </Link>
              ) : "Not converted"}

            </DetailField>

          </DetailsPanel>

          <DetailsPanel title="Quotation items">

            {items.length === 0 ? (
              <p className="text-sm text-muted">
                No quotation items available.
              </p>
            ) : (
              <div className="space-y-4">

                {items.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-lg border
                      border-line p-4"
                  >
                    <div className="flex
                      items-start gap-3">

                      <div className="flex h-11 w-11
                        shrink-0 items-center
                        justify-center rounded-lg
                        bg-primary-light text-primary">

                        <Package size={23} />
                      </div>

                      <div className="flex-1">

                        <h3 className="font-semibold
                          text-primary">

                          {item.product_name}
                        </h3>

                        <p className="text-xs text-muted">
                          {item.width_mm} ×{" "}
                          {item.height_mm} mm
                          {" · "}
                          {item.quantity} units
                        </p>
                      </div>

                      <p className="font-semibold
                        text-primary">

                        {formatCurrency(
                          item.total_amount,
                          quote.currency
                        )}
                      </p>
                    </div>

                    <div className="mt-3 border-t
                      border-line pt-2">

                      <DetailField label="Unit price">
                        {formatCurrency(
                          item.unit_price,
                          quote.currency,
                          4
                        )}
                      </DetailField>

                      <DetailField label="Material">
                        {item.configuration?.materialName ||
                          "—"}
                      </DetailField>

                      {Array.isArray(
                        item.configuration?.selectedOptions
                      ) &&
                        item.configuration.selectedOptions.map(
                          (option, index) => (
                            <DetailField
                              key={
                                option.optionId ||
                                index
                              }
                              label={
                                option.optionName ||
                                "Option"
                              }
                            >
                              {option.value}
                            </DetailField>
                          )
                        )}

                      <DetailField label="Discount">
                        {formatCurrency(
                          item.discount_amount,
                          quote.currency
                        )}
                      </DetailField>

                      <DetailField label="VAT rate">
                        {item.tax_rate}%
                      </DetailField>

                      <DetailField label="VAT amount">
                        {formatCurrency(
                          item.tax_amount,
                          quote.currency
                        )}
                      </DetailField>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </DetailsPanel>

          <DetailsPanel title="Customer notes">

            <p className="whitespace-pre-wrap
              break-words text-sm text-muted">

              {quote.customer_notes ||
                "No additional customer notes."}
            </p>
          </DetailsPanel>
        </div>

        <div className="space-y-5">

          <DetailsPanel title="Pricing summary">

            <SalesMoneySummary record={quote} />

          </DetailsPanel>

          <DetailsPanel title="Quotation actions">

            {quote.order_id && (
              <Link
                to={`/admin/orders/${quote.order_id}`}
                className="block rounded-lg
                  bg-primary px-4 py-3 text-center
                  text-sm font-medium text-white"
              >
                View converted order
              </Link>
            )}

            {canCancel && !showCancel && (
              <Button
                variant="danger"
                fullWidth
                onClick={() => {
                  setActionError("");
                  setShowCancel(true);
                }}
              >
                Cancel quotation
              </Button>
            )}

            {!canCancel && !quote.order_id && (
              <p className="text-sm text-muted">
                No status actions are available
                for this quotation.
              </p>
            )}

            {showCancel && (
              <form
                onSubmit={handleCancel}
                className="space-y-3"
              >
                <div className="flex items-start
                  gap-2 rounded-lg bg-amber-50
                  p-3 text-sm text-amber-800">

                  <AlertTriangle
                    size={18}
                    className="shrink-0"
                  />

                  Cancelling this quotation will
                  prevent the customer from
                  converting it into an order.
                </div>

                <label className="block text-sm
                  font-medium">

                  Cancellation reason

                  <textarea
                    required
                    minLength={5}
                    maxLength={1000}
                    rows={4}
                    disabled={saving}
                    value={reason}
                    onChange={(event) =>
                      setReason(event.target.value)
                    }
                    className="mt-2 w-full
                      rounded-lg border border-line
                      p-3 outline-none
                      focus:border-accent"
                  />
                </label>

                {actionError && (
                  <p
                    role="alert"
                    className="text-sm text-danger"
                  >
                    {actionError}
                  </p>
                )}

                <Button
                  type="submit"
                  variant="danger"
                  fullWidth
                  loading={saving}
                  disabled={
                    saving ||
                    reason.trim().length < 5
                  }
                >
                  Confirm cancellation
                </Button>

                <Button
                  variant="outline"
                  fullWidth
                  disabled={saving}
                  onClick={() => {
                    setShowCancel(false);
                    setReason("");
                    setActionError("");
                  }}
                >
                  Keep quotation
                </Button>
              </form>
            )}
          </DetailsPanel>
        </div>
      </div>
    </div>
  );
}