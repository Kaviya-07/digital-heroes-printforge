import {
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  CheckCircle2,
  Clock3,
  AlertCircle,
  Download,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

import Button from "../../components/common/Button";
import CheckoutSteps from "../../components/checkout/CheckoutSteps";

import {
  getPaymentStatus,
  downloadInvoice,
} from "../../services/payment.service";

import {
  normalizePaymentStatus,
  getErrorMessage,
} from "../../utils/checkoutUtils";

export default function PaymentSuccessPage() {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const orderId =
    searchParams.get("orderId");

  const [status, setStatus] =
    useState("pending");

  const [details, setDetails] =
    useState(null);

  const [checking, setChecking] =
    useState(true);

  const [downloading, setDownloading] =
    useState(false);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!orderId) {
      setError("Order reference is missing.");
      setChecking(false);
      return;
    }

    let active = true;
    let timer;
    let attempts = 0;

    async function checkPayment() {
      try {
        const result =
          await getPaymentStatus(orderId);

        if (!active) return;

        const currentStatus =
          normalizePaymentStatus(result);

        setStatus(currentStatus);
        setDetails(result);
        setError("");

        if (
          [
            "paid",
            "failed",
            "cancelled",
            "refunded",
            "partially_refunded",
          ].includes(currentStatus)
        ) {
          setChecking(false);
          return;
        }

        attempts += 1;

        if (attempts < 15) {
          timer = setTimeout(
            checkPayment,
            2000
          );
        } else {
          setChecking(false);
        }
      } catch (error) {
        if (!active) return;

        setError(getErrorMessage(error));
        setChecking(false);
      }
    }

    setChecking(true);
    checkPayment();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [orderId, retry]);

  async function handleInvoice() {
    setDownloading(true);
    setError("");

    try {
      const result =
        await downloadInvoice(orderId);

      const signedUrl =
        result.signedUrl ||
        result.downloadUrl ||
        result.url;

      if (!signedUrl) {
        throw new Error(
          "Invoice download URL is unavailable."
        );
      }

      const url = new URL(signedUrl);

      if (url.protocol !== "https:") {
        throw new Error(
          "Invalid invoice download URL."
        );
      }

      window.location.assign(url.href);

    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setDownloading(false);
    }
  }

  const paid = status === "paid";

  const unsuccessful = [
    "failed",
    "cancelled",
    "refunded",
    "partially_refunded",
  ].includes(status);

  const orderNumber =
    details?.order?.order_number ||
    details?.orderNumber ||
    details?.order_number;

  return (
    <div className="page-container py-12">

      <CheckoutSteps currentStep={3} />

      <div className="mx-auto max-w-2xl
        rounded-2xl border border-line
        bg-white p-8 text-center sm:p-12">

        <div
          className={`mx-auto flex
            h-20 w-20 items-center
            justify-center rounded-full ${
              paid
                ? "bg-accent-light text-accent"
                : unsuccessful
                ? "bg-red-50 text-danger"
                : "bg-amber-50 text-amber-600"
            }`}
        >
          {paid ? (
            <CheckCircle2 size={42} />
          ) : unsuccessful ? (
            <AlertCircle size={42} />
          ) : (
            <Clock3 size={42} />
          )}
        </div>

        <h1 className="mt-6 text-3xl
          font-bold text-primary">

          {paid
            ? "Payment successful!"
            : unsuccessful
            ? "Payment not confirmed"
            : "Verifying your payment"}
        </h1>

        <p className="mt-4 text-sm
          leading-relaxed text-muted">

          {paid
            ? "Thank you for your order. Your payment has been confirmed. Our team will review your artwork before production."
            : unsuccessful
            ? "Your payment is not currently marked as paid. Please review your order status."
            : "We are waiting for secure payment confirmation. This may take a few moments."}
        </p>

        {orderNumber && (
          <div className="mt-6 rounded-xl
            bg-background p-5">

            <p className="text-xs text-muted">
              Order reference
            </p>

            <p className="mt-2 text-xl
              font-bold text-primary">

              {orderNumber}
            </p>
          </div>
        )}

        {checking && !paid && (
          <div className="mt-6 flex
            items-center justify-center
            gap-2 text-sm text-muted">

            <RefreshCw
              size={17}
              className="animate-spin"
            />

            Checking payment status...
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-lg
              bg-red-50 p-4
              text-sm text-danger"
          >
            {error}
          </p>
        )}

        <div className="mt-8 flex
          flex-col justify-center gap-3
          sm:flex-row">

          {paid && (
            <Button
              variant="outline"
              loading={downloading}
              onClick={handleInvoice}
            >
              <Download size={18} />
              Download invoice
            </Button>
          )}

          {!paid &&
            !checking &&
            !unsuccessful &&
            orderId && (
            <Button
              variant="outline"
              onClick={() =>
                setRetry((value) => value + 1)
              }
            >
              <RefreshCw size={17} />
              Check again
            </Button>
          )}

          <Button
            onClick={() =>
              navigate(
                orderId
                  ? `/account/orders/${orderId}`
                  : "/account/orders"
              )
            }
          >
            View order
            <ArrowRight size={17} />
          </Button>
        </div>

        <button
          type="button"
          onClick={() =>
            navigate("/products")
          }
          className="mt-6 text-sm
            font-medium text-accent"
        >
          Continue shopping
        </button>
      </div>
    </div>
  );
}