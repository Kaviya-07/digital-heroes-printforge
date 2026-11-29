import {
  useState,
} from "react";

import {
  Link,
} from "react-router-dom";

import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
import OrderStatus from "../../components/account/OrderStatus";

import useAccountData from "../../hooks/useAccountData";

import {
  getQuotes,
  getQuote,
} from "../../services/checkout.service";

import {
  extractList,
  formatDate,
} from "../../services/account.service";

import {
  formatCurrency,
} from "../../utils/currency";

import {
  normalizeQuote,
  getErrorMessage,
} from "../../utils/checkoutUtils";

export default function QuotesPage() {
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");

  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(
    () => getQuotes({ page: 1, limit: 100 })
  );

  const quotes = extractList(data, "quotes");

  async function viewQuote(id) {
    setBusy(id);
    setActionError("");

    try {
      const result = await getQuote(id);

      setSelected(normalizeQuote(result));
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusy("");
    }
  }

  function quoteStatus(quote) {
    if (
      ["draft", "issued", "accepted"].includes(
        quote.status
      ) &&
      quote.valid_until &&
      new Date(quote.valid_until).getTime() < Date.now()
    ) {
      return "expired";
    }

    return quote.status;
  }

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-primary">
          My quotations
        </h1>

        <p className="mt-2 text-muted">
          Review your generated price quotations.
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
            <h2 className="text-lg font-semibold text-primary">
              {selected.quote_number}
            </h2>

            <button
              onClick={() => setSelected(null)}
              className="text-accent"
            >
              Close
            </button>
          </div>

          <div className="mt-3">
            <OrderStatus
              status={quoteStatus(selected)}
            />
          </div>

          <div className="mt-4 space-y-3">
            {(selected.quote_items ||
              selected.items ||
              []).map((item) => (
              <div
                key={item.id}
                className="flex justify-between
                  gap-3 border-b border-line pb-3"
              >
                <div>
                  <p className="font-medium">
                    {item.product_name}
                  </p>

                  <p className="text-xs text-muted">
                    Quantity: {item.quantity}
                  </p>
                </div>

                <p className="font-medium">
                  {formatCurrency(
                    item.total_amount,
                    selected.currency
                  )}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-4 text-sm text-muted">
            Valid until: {formatDate(selected.valid_until)}
          </p>

          <p className="mt-2 text-2xl font-bold text-primary">
            {formatCurrency(
              selected.total_amount,
              selected.currency
            )}
          </p>

          <Link
            to="/cart"
            className="mt-4 inline-block
              font-medium text-accent"
          >
            Review current cart
          </Link>
        </section>
      )}

      {loading ? (
        <Loader message="Loading quotations..." />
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
        <div className="overflow-x-auto
          rounded-xl border border-line bg-white">

          <table className="w-full min-w-[650px]
            text-left text-sm">

            <thead className="bg-background text-muted">
              <tr>
                {[
                  "Reference",
                  "Created",
                  "Valid until",
                  "Total",
                  "Status",
                  "Action",
                ].map((heading) => (
                  <th key={heading} className="p-4">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {quotes.map((quote) => (
                <tr
                  key={quote.id}
                  className="border-t border-line"
                >
                  <td className="p-4 font-semibold text-primary">
                    {quote.quote_number}
                  </td>

                  <td className="p-4">
                    {formatDate(quote.created_at)}
                  </td>

                  <td className="p-4">
                    {formatDate(quote.valid_until)}
                  </td>

                  <td className="p-4 font-medium">
                    {formatCurrency(
                      quote.total_amount,
                      quote.currency
                    )}
                  </td>

                  <td className="p-4">
                    <OrderStatus
                      status={quoteStatus(quote)}
                    />
                  </td>

                  <td className="p-4">
                    <Button
                      size="sm"
                      variant="outline"
                      loading={busy === quote.id}
                      disabled={Boolean(busy)}
                      onClick={() =>
                        viewQuote(quote.id)
                      }
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}

              {!quotes.length && (
                <tr>
                  <td
                    colSpan={6}
                    className="p-10 text-center text-muted"
                  >
                    No quotations available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}