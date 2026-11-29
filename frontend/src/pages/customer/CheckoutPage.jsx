import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  ArrowLeft,
  CreditCard,
  LockKeyhole,
  AlertCircle,
  ShoppingBag,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";

import CheckoutSteps from "../../components/checkout/CheckoutSteps";
import AddressForm from "../../components/checkout/AddressForm";
import OrderSummary from "../../components/checkout/OrderSummary";

import useCartStore from "../../stores/cartStore";

import {
  createQuote,
  createOrder,
} from "../../services/checkout.service";

import {
  redirectToPayment,
} from "../../services/payment.service";

import {
  emptyAddress,
  validateAddress,
  cleanAddress,
  normalizeQuote,
  normalizeOrder,
  getErrorMessage,
} from "../../utils/checkoutUtils";

import {
  formatCurrency,
} from "../../utils/currency";

export default function CheckoutPage() {
  const navigate = useNavigate();

  const {
    cart,
    loading,
    loadCart,
  } = useCartStore();

  const [billing, setBilling] =
    useState(emptyAddress);

  const [shipping, setShipping] =
    useState(emptyAddress);

  const [sameAsBilling, setSameAsBilling] =
    useState(true);

  const [billingErrors, setBillingErrors] =
    useState({});

  const [shippingErrors, setShippingErrors] =
    useState({});

  const [customerNotes, setCustomerNotes] =
    useState("");

  const [acceptedTerms, setAcceptedTerms] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [createdOrderId, setCreatedOrderId] =
    useState(null);

  const [error, setError] = useState("");

  const [stage, setStage] = useState("");

  useEffect(() => {
    loadCart().catch((error) => {
      setError(getErrorMessage(error));
    });
  }, [loadCart]);

  function updateBilling(key, value) {
    setBilling((previous) => ({
      ...previous,
      [key]: value,
    }));

    setBillingErrors((previous) => ({
      ...previous,
      [key]: "",
    }));
  }

  function updateShipping(key, value) {
    setShipping((previous) => ({
      ...previous,
      [key]: value,
    }));

    setShippingErrors((previous) => ({
      ...previous,
      [key]: "",
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setError("");

    // If order creation already succeeded,
    // retry payment without creating another order.

    if (createdOrderId) {
      setSubmitting(true);

      try {
        setStage("Opening secure payment...");

        await redirectToPayment(
          createdOrderId
        );
      } catch (error) {
        setError(getErrorMessage(error));
      } finally {
        setSubmitting(false);
        setStage("");
      }

      return;
    }

    const billingValidation =
      validateAddress(billing);

    const shippingValidation =
      sameAsBilling
        ? {}
        : validateAddress(shipping);

    setBillingErrors(billingValidation);
    setShippingErrors(shippingValidation);

    if (
      Object.keys(billingValidation).length ||
      Object.keys(shippingValidation).length
    ) {
      setError(
        "Please complete the required address fields."
      );

      return;
    }

    if (!acceptedTerms) {
      setError(
        "Accept the terms and conditions before continuing."
      );

      return;
    }

    if (!cart?.canCheckout) {
      setError(
        "Your cart is not ready for checkout."
      );

      return;
    }

    setSubmitting(true);

    try {
      // Step 1: Generate a fresh server quote.

      setStage("Confirming order pricing...");

      const quoteResult =
        await createQuote(customerNotes);

      const quote =
        normalizeQuote(quoteResult);

      const quoteId =
        quote.id ||
        quote.quoteId ||
        quoteResult.quoteId;

      if (!quoteId) {
        throw new Error(
          "Quotation ID was not returned."
        );
      }

      const quotedTotal = Number(
        quote.total_amount ??
        quote.totalAmount ??
        quote.summary?.totalAmount
      );

      if (!Number.isFinite(quotedTotal)) {
        throw new Error(
          "Unable to verify quotation total."
        );
      }

      if (
        Math.round(quotedTotal * 100) !==
        Math.round(
          cart.summary.totalAmount * 100
        )
      ) {
        await loadCart();

        throw new Error(
          "Your order price has changed. Review the updated total and submit again."
        );
      }

      // Step 2: Create order.

      setStage("Creating your order...");

      const orderResult = await createOrder({
        quoteId,

        billingAddress:
          cleanAddress(billing),

        sameAsBilling,

        ...(!sameAsBilling
          ? {
              shippingAddress:
                cleanAddress(shipping),
            }
          : {}),

        customerNotes:
          customerNotes.trim(),
      });

      const order =
        normalizeOrder(orderResult);

      const orderId =
        order.id ||
        order.orderId ||
        orderResult.orderId;

      if (!orderId) {
        throw new Error(
          "Order ID was not returned."
        );
      }

      setCreatedOrderId(orderId);

      // Step 3: Open Stripe hosted Checkout.

      setStage("Opening secure payment...");

      await redirectToPayment(orderId);

    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
      setStage("");
    }
  }

  if (loading && !cart) {
    return (
      <Loader message="Preparing checkout..." />
    );
  }

  if (!cart && error) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={AlertCircle}
          title="Unable to prepare checkout"
          description={error}
          actionLabel="Return to cart"
          onAction={() => navigate("/cart")}
        />
      </div>
    );
  }

  if (
    !createdOrderId &&
    (!cart?.items?.length || !cart.canCheckout)
  ) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is not ready"
          description="Add products and complete artwork requirements before checkout."
          actionLabel="Return to cart"
          onAction={() => navigate("/cart")}
        />
      </div>
    );
  }

  return (
    <div className="page-container py-10">

      <CheckoutSteps currentStep={2} />

      <Link
        to="/cart"
        className="mb-5 inline-flex
          items-center gap-2
          text-sm text-accent"
      >
        <ArrowLeft size={16} />
        Back to cart
      </Link>

      <h1 className="text-3xl
        font-bold text-primary">

        Checkout
      </h1>

      <p className="mt-2 text-muted">
        Complete your delivery details
        and secure payment.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 flex
            items-start gap-3 rounded-lg
            bg-red-50 p-4
            text-sm text-danger"
        >
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          {error}
        </div>
      )}

      {createdOrderId && (
        <div className="mt-5 rounded-lg
          bg-accent-light p-4
          text-sm text-primary">

          Your order has been created.
          You can retry payment without
          creating a duplicate order.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid
          grid-cols-1 items-start gap-6
          lg:grid-cols-[minmax(0,1fr)_380px]"
      >
        <div className="space-y-5">

          <AddressForm
            title="Billing information"
            address={billing}
            errors={billingErrors}
            onChange={updateBilling}
            disabled={
              submitting ||
              Boolean(createdOrderId)
            }
          />

          <section className="rounded-xl
            border border-line bg-white p-6">

            <h2 className="text-lg
              font-semibold text-primary">

              Shipping information
            </h2>

            <label className="mt-4 flex
              items-center gap-3 text-sm">

              <input
                type="checkbox"
                checked={sameAsBilling}
                disabled={
                  submitting ||
                  Boolean(createdOrderId)
                }
                onChange={(event) =>
                  setSameAsBilling(
                    event.target.checked
                  )
                }
                className="h-4 w-4
                  accent-[#168477]"
              />

              Shipping address is the
              same as billing address
            </label>
          </section>

          {!sameAsBilling && (
            <AddressForm
              title="Shipping address"
              address={shipping}
              errors={shippingErrors}
              onChange={updateShipping}
              disabled={
                submitting ||
                Boolean(createdOrderId)
              }
            />
          )}

          <section className="rounded-xl
            border border-line bg-white p-6">

            <h2 className="text-lg
              font-semibold text-primary">

              Order instructions
            </h2>

            <textarea
              value={customerNotes}
              disabled={
                submitting ||
                Boolean(createdOrderId)
              }
              maxLength={1000}
              rows={4}
              placeholder="Add any special printing or delivery instructions..."
              onChange={(event) =>
                setCustomerNotes(
                  event.target.value
                )
              }
              className="mt-4 w-full
                rounded-lg border border-line
                p-3 text-sm outline-none
                focus:border-accent"
            />

            <p className="mt-1 text-right
              text-xs text-muted">

              {customerNotes.length}/1000
            </p>
          </section>

          <section className="rounded-xl
            border border-line bg-white p-6">

            <h2 className="text-lg
              font-semibold text-primary">

              Payment method
            </h2>

            <div className="mt-4 flex
              items-center gap-4 rounded-lg
              border border-accent
              bg-accent-light p-4">

              <CreditCard
                size={28}
                className="text-primary"
              />

              <div className="flex-1">
                <p className="font-semibold
                  text-primary">

                  Credit / Debit Card
                </p>

                <p className="mt-1
                  text-xs text-muted">

                  Secure payment through Stripe
                </p>
              </div>

              <LockKeyhole
                size={19}
                className="text-accent"
              />
            </div>

            <p className="mt-4 text-xs
              leading-relaxed text-muted">

              You will be redirected to
              Stripe's secure payment page.
              PrintForge does not collect
              your card information.
            </p>
          </section>

          <label className="flex items-start
            gap-3 text-sm text-muted">

            <input
              type="checkbox"
              checked={acceptedTerms}
              disabled={
                submitting ||
                Boolean(createdOrderId)
              }
              onChange={(event) =>
                setAcceptedTerms(
                  event.target.checked
                )
              }
              className="mt-1 h-4 w-4
                shrink-0 accent-[#168477]"
            />

            <span>
              I agree to the{" "}
              <Link
                to="/terms"
                target="_blank"
                className="text-accent underline"
              >
                Terms & Conditions
              </Link>
              {" "}and{" "}
              <Link
                to="/privacy"
                target="_blank"
                className="text-accent underline"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>
        </div>

        <div className="space-y-5
          lg:sticky lg:top-32">

          <section className="rounded-xl
            border border-line bg-white p-5">

            <h2 className="font-semibold
              text-primary">

              Your products
            </h2>

            <div className="mt-4 space-y-4">
              {cart?.items.map((item) => (
                <div
                  key={item.id}
                  className="flex
                    justify-between gap-3
                    border-b border-line
                    pb-4 last:border-0
                    last:pb-0"
                >
                  <div className="flex-1">
                    <p className="text-sm
                      font-medium">

                      {item.products?.name ||
                        item.product?.name ||
                        item.product_name}
                    </p>

                    <p className="mt-1
                      text-xs text-muted">

                      {item.width_mm} ×{" "}
                      {item.height_mm} mm
                    </p>

                    <p className="mt-1
                      text-xs text-muted">

                      Quantity: {item.quantity}
                    </p>
                  </div>

                  <span className="text-sm
                    font-semibold text-primary">

                    {formatCurrency(
                      item.pricing?.totalAmount ??
                      item.total_amount ??
                      0,
                      cart.currency
                    )}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <OrderSummary
            summary={cart?.summary}
            currency={cart?.currency}
          >
            <Button
              type="submit"
              fullWidth
              loading={submitting}
              disabled={
                submitting ||
                (!createdOrderId &&
                  !acceptedTerms)
              }
            >
              <LockKeyhole size={17} />

              {createdOrderId
                ? "Retry payment"
                : `Pay ${formatCurrency(
                    cart?.summary?.totalAmount || 0,
                    cart?.currency || "GBP"
                  )}`}
            </Button>

            {stage && (
              <p
                role="status"
                className="text-center
                  text-xs text-muted"
              >
                {stage}
              </p>
            )}
          </OrderSummary>
        </div>
      </form>
    </div>
  );
}