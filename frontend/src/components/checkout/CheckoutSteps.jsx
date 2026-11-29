import {
  ShoppingCart,
  MapPin,
  CreditCard,
  Check,
} from "lucide-react";

const steps = [
  {
    id: 1,
    label: "Shopping cart",
    icon: ShoppingCart,
  },
  {
    id: 2,
    label: "Checkout",
    icon: MapPin,
  },
  {
    id: 3,
    label: "Payment",
    icon: CreditCard,
  },
];

export default function CheckoutSteps({
  currentStep = 1,
}) {
  return (
    <div className="mx-auto mb-8 flex
      max-w-3xl items-center">

      {steps.map((step, index) => {
        const completed =
          currentStep > step.id;

        const active =
          currentStep === step.id;

        const Icon = completed
          ? Check
          : step.icon;

        return (
          <div
            key={step.id}
            className="flex flex-1
              items-center last:flex-none"
          >
            <div className="flex flex-col
              items-center gap-2">

              <div
                className={`flex h-11 w-11
                  items-center justify-center
                  rounded-full ${
                    completed || active
                      ? "bg-primary text-white"
                      : "bg-white text-muted border border-line"
                  }`}
              >
                <Icon size={19} />
              </div>

              <span
                className={`text-center
                  text-xs font-medium ${
                    active || completed
                      ? "text-primary"
                      : "text-muted"
                  }`}
              >
                {step.label}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div
                className={`mx-3 mb-6
                  h-px flex-1 ${
                    completed
                      ? "bg-accent"
                      : "bg-line"
                  }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}