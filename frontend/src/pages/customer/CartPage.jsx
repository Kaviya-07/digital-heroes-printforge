import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  ShoppingCart,
  ArrowLeft,
  ArrowRight,
  FileText,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";

import CheckoutSteps from "../../components/checkout/CheckoutSteps";
import CartItem from "../../components/checkout/CartItem";
import OrderSummary from "../../components/checkout/OrderSummary";

import useCartStore from "../../stores/cartStore";

import {
  createQuote,
} from "../../services/checkout.service";

import {
  normalizeQuote,
  getErrorMessage,
} from "../../utils/checkoutUtils";

export default function CartPage() {
  const navigate = useNavigate();

  const {
    cart,
    items,
    loading,
    updating,
    error,
    loadCart,
    updateQuantity,
    removeItem,
    clearError,
  } = useCartStore();

  const [quoteLoading, setQuoteLoading] =
    useState(false);

  const [quote, setQuote] = useState(null);

  const [quoteError, setQuoteError] =
    useState("");

  useEffect(() => {
    loadCart().catch(() => {});
  }, [loadCart]);

  async function handleQuote() {
    setQuoteLoading(true);
    setQuoteError("");
    setQuote(null);

    try {
      const result = await createQuote();

      setQuote(normalizeQuote(result));
    } catch (error) {
      setQuoteError(
        getErrorMessage(error)
      );
    } finally {
      setQuoteLoading(false);
    }
  }

  async function handleUpdate(
    itemId,
    quantity
  ) {
    setQuote(null);

    return updateQuantity(
      itemId,
      quantity
    );
  }

  async function handleRemove(itemId) {
    setQuote(null);

    return removeItem(itemId);
  }

  if (loading && !cart) {
    return (
      <Loader message="Loading shopping cart..." />
    );
  }

  if (error && !cart) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={AlertCircle}
          title="Unable to load cart"
          description={error}
          actionLabel="Try again"
          onAction={() =>
            loadCart().catch(() => {})
          }
        />
      </div>
    );
  }

  return (
    <div className="page-container py-10">

      <CheckoutSteps currentStep={1} />

      <Link
        to="/products"
        className="mb-5 inline-flex
          items-center gap-2 text-sm
          text-accent"
      >
        <ArrowLeft size={16} />
        Continue shopping
      </Link>

      <h1 className="text-3xl
        font-bold text-primary">

        Shopping cart
      </h1>

      <p className="mt-2 text-muted">
        Review your products and artwork
        before placing your order.
      </p>

      {!items.length ? (
        <div className="mt-8 rounded-xl
          border border-line bg-white py-12">

          <EmptyState
            icon={ShoppingCart}
            title="Your cart is empty"
            description="Explore our printing products and create your personalised artwork."
            actionLabel="Browse products"
            onAction={() =>
              navigate("/products")
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid
          grid-cols-1 items-start gap-6
          lg:grid-cols-[minmax(0,1fr)_360px]">

          <div className="space-y-4">

            {(error || quoteError) && (
              <div className="rounded-lg
                bg-red-50 p-4
                text-sm text-danger">

                {error || quoteError}

                <button
                  type="button"
                  className="ml-3 underline"
                  onClick={() => {
                    clearError();
                    setQuoteError("");
                  }}
                >
                  Dismiss
                </button>
              </div>
            )}

            {quote && (
              <div className="rounded-lg
                border border-accent/20
                bg-accent-light p-4">

                <div className="flex
                  items-center gap-2
                  font-semibold text-primary">

                  <CheckCircle2 size={20} />

                  Quotation generated
                </div>

                <p className="mt-2
                  text-sm text-muted">

                  Reference:{" "}
                  {quote.quote_number ||
                    quote.quoteNumber}
                </p>

                {quote.valid_until && (
                  <p className="mt-1
                    text-xs text-muted">

                    Valid until:{" "}
                    {new Date(
                      quote.valid_until
                    ).toLocaleDateString("en-GB")}
                  </p>
                )}
              </div>
            )}

            <div className="flex
              items-center justify-between">

              <h2 className="font-semibold
                text-primary">

                Your products
              </h2>

              <span className="text-sm
                text-muted">

                {items.length} items
              </span>
            </div>

            {items.map((item) => (
              <CartItem
                key={item.id}
                item={item}
                currency={cart.currency}
                disabled={
                  updating ||
                  loading ||
                  quoteLoading
                }
                onUpdate={handleUpdate}
                onRemove={handleRemove}
              />
            ))}
          </div>

          <div className="lg:sticky lg:top-32">
            <OrderSummary
              summary={cart.summary}
              currency={cart.currency}
            >
              {!cart.canCheckout && (
                <p className="rounded-lg
                  bg-amber-50 p-3
                  text-xs text-amber-800">

                  Complete the artwork
                  requirements before checkout.
                </p>
              )}

              <Button
                fullWidth
                disabled={
                  !cart.canCheckout ||
                  updating ||
                  loading ||
                  quoteLoading
                }
                onClick={() =>
                  navigate("/checkout")
                }
              >
                Proceed to checkout
                <ArrowRight size={17} />
              </Button>

              <Button
                fullWidth
                variant="outline"
                loading={quoteLoading}
                disabled={
                  !cart.canCheckout ||
                  updating ||
                  loading
                }
                onClick={handleQuote}
              >
                <FileText size={17} />
                Generate quotation
              </Button>
            </OrderSummary>
          </div>
        </div>
      )}
    </div>
  );
}