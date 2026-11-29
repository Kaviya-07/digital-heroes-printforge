import {
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  CreditCard,
  AlertCircle,
  RefreshCw,
  ArrowRight,
} from "lucide-react";

import Button from "../../components/common/Button";
import CheckoutSteps from "../../components/checkout/CheckoutSteps";

import {
  redirectToPayment,
  getPaymentStatus,
} from "../../services/payment.service";

import {
  getErrorMessage,
  normalizePaymentStatus,
} from "../../utils/checkoutUtils";

export default function PaymentCancelPage() {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const orderId =
    searchParams.get("orderId");

  const [loading, setLoading] =
    useState(false);

  const [checking, setChecking] =
    useState(Boolean(orderId));

  const [status, setStatus] =
    useState("unknown");

  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderId) return;

    let active = true;

    async function verifyStatus() {
      try {
        const result =
          await getPaymentStatus(orderId);

        if (!active) return;

        const paymentStatus =
          normalizePaymentStatus(result);

        setStatus(paymentStatus);

        if (paymentStatus === "paid") {
          navigate(
            `/payment/success?orderId=${orderId}`,
            { replace: true }
          );
        }
      } catch (error) {
        if (active) {
          setError(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    verifyStatus();

    return () => {
      active = false;
    };
  }, [orderId, navigate]);

  async function retryPayment() {
    if (!orderId) return;

    setLoading(true);
    setError("");

    try {
      await redirectToPayment(orderId);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  const canRetry = [
    "pending",
    "processing",
    "failed",
  ].includes(status);

  return (
    <div className="page-container py-12">

      <CheckoutSteps currentStep={3} />

      <div className="mx-auto max-w-xl
        rounded-2xl border border-line
        bg-white p-8 text-center sm:p-12">

        <div className="mx-auto flex
          h-20 w-20 items-center
          justify-center rounded-full
          bg-amber-50 text-amber-600">

          <CreditCard size={40} />
        </div>

        <h1 className="mt-6 text-3xl
          font-bold text-primary">

          Checkout interrupted
        </h1>

        <p className="mt-4 text-sm
          leading-relaxed text-muted">

          You have returned from the
          payment page without a confirmed
          payment result.
        </p>

        <div className="mt-6 rounded-lg
          bg-background p-4 text-left">

          <div className="flex
            items-start gap-3">

            <AlertCircle
              size={20}
              className="shrink-0
                text-amber-600"
            />

            <p className="text-sm text-muted">
              Your existing order is retained.
              You do not need to recreate
              your artwork or place another
              order to retry payment.
            </p>
          </div>
        </div>

        {error && (
          <p className="mt-5 rounded-lg
            bg-red-50 p-4
            text-sm text-danger">

            {error}
          </p>
        )}

        <div className="mt-7 space-y-3">

          {orderId && canRetry && (
            <Button
              fullWidth
              loading={loading}
              disabled={checking}
              onClick={retryPayment}
            >
              <RefreshCw size={17} />
              Retry payment
            </Button>
          )}

          <Button
            fullWidth
            variant="outline"
            onClick={() =>
              navigate(
                orderId
                  ? `/account/orders/${orderId}`
                  : "/account/orders"
              )
            }
          >
            View my order
            <ArrowRight size={17} />
          </Button>

          <Button
            fullWidth
            variant="ghost"
            onClick={() =>
              navigate("/products")
            }
          >
            Continue shopping
          </Button>
        </div>
      </div>
    </div>
  );
}