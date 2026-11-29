import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ChevronRight,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  PackageSearch,
  ShieldCheck,
  Info,
} from "lucide-react";

import ProductOverview from "../../components/configuration/ProductOverview";
import MaterialSelector from "../../components/configuration/MaterialSelector";
import DimensionSelector from "../../components/configuration/DimensionSelector";
import QuantitySelector from "../../components/configuration/QuantitySelector";
import DynamicOptions from "../../components/configuration/DynamicOptions";
import VolumeDiscounts from "../../components/configuration/VolumeDiscounts";
import PriceSummary from "../../components/configuration/PriceSummary";
import DesignMethodSelector from "../../components/configuration/DesignMethodSelector";

import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import Button from "../../components/common/Button";

import {
  getProductDetails,
} from "../../services/product.service";

import {
  normalizeProductDetails,
  validateConfiguration,
} from "../../utils/productConfiguration";

import {
  getProductDivision,
} from "../../utils/productImage";

import useProductPricing from "../../hooks/useProductPricing";
import useConfigurationStore from "../../stores/configurationStore";
import useAuthStore from "../../stores/authStore";

export default function ProductDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loadedSlug, setLoadedSlug] =
    useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [retry, setRetry] = useState(0);

  const user = useAuthStore(
    (state) => state.user
  );

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const configuration = useConfigurationStore(
    (state) =>
      product
        ? state.configurations[product.id]
        : null
  );

  const initializeProduct =
    useConfigurationStore(
      (state) => state.initializeProduct
    );

  const updateConfiguration =
    useConfigurationStore(
      (state) => state.updateConfiguration
    );

  const updateOption =
    useConfigurationStore(
      (state) => state.updateOption
    );

  const resetConfiguration =
    useConfigurationStore(
      (state) => state.resetConfiguration
    );

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      setLoading(true);
      setError("");
      setNotFound(false);
      setProduct(null);

      try {
        const response =
          await getProductDetails(slug);

        if (!active) return;

        const details =
          normalizeProductDetails(response);

        const savedConfiguration =
          initializeProduct(details);

        const savedErrors =
          validateConfiguration(
            details,
            savedConfiguration
          );

        if (
          Object.keys(savedErrors).length > 0
        ) {
          resetConfiguration(details);
        }

        setProduct(details);
        setLoadedSlug(slug);
      } catch (err) {
        if (!active) return;

        if (err.response?.status === 404) {
          setNotFound(true);
        }

        setError(
          err.response?.data?.message ||
          "Unable to load product details."
        );

        setLoadedSlug(slug);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      active = false;
    };
  }, [
    slug,
    retry,
    initializeProduct,
    resetConfiguration,
  ]);

  const {
    pricing,
    loading: pricingLoading,
    error: pricingError,
    validationErrors,
    isValid,
    retry: retryPricing,
  } = useProductPricing(
    loadedSlug === slug ? product : null,
    configuration
  );

  function handleUpdate(updates) {
    if (!product) return;

    updateConfiguration(
      product.id,
      updates
    );
  }

  function handleOptionChange(
    optionId,
    valueId
  ) {
    if (!product) return;

    updateOption(
      product.id,
      optionId,
      valueId
    );
  }

  function handleContinue() {
    if (
      !product ||
      !configuration ||
      !pricing ||
      !isValid ||
      pricingLoading
    ) {
      return;
    }

    const destination =
      `/editor/${product.id}?method=${
        encodeURIComponent(
          configuration.designMethod
        )
      }`;

    if (!isAuthenticated) {
      navigate("/login", {
        state: {
          from: destination,
        },
      });

      return;
    }

    if (user?.role !== "customer") {
      return;
    }

    navigate(destination);
  }

  if (
    loading ||
    loadedSlug !== slug
  ) {
    return (
      <div className="page-container py-24">
        <Loader
          message="Loading product details..."
        />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="page-container py-16">
        <EmptyState
          icon={PackageSearch}
          title="Product not found"
          description="This product may no longer be available."
          actionLabel="Explore products"
          onAction={() =>
            navigate("/products")
          }
        />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="page-container py-16">

        <div className="mx-auto max-w-lg
          rounded-xl border border-line
          bg-white p-8 text-center">

          <AlertCircle
            size={35}
            className="mx-auto text-danger"
          />

          <h1 className="mt-4 text-xl
            font-semibold text-ink">

            Unable to load product
          </h1>

          <p className="my-4 text-sm text-muted">
            {error}
          </p>

          <Button
            onClick={() =>
              setRetry((value) => value + 1)
            }
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!configuration) {
    return (
      <Loader
        message="Preparing configuration..."
      />
    );
  }

  const division =
    getProductDivision(product);

  const currency =
    pricing?.currency ||
    product.pricing?.currency ||
    "GBP";

  const isAdmin =
    isAuthenticated &&
    user?.role === "admin";

  const validDesignMethod =
    (
      ["editor", "template"].includes(
        configuration.designMethod
      ) &&
      product.supports_custom_design
    ) ||
    (
      configuration.designMethod === "upload" &&
      product.supports_artwork_upload
    );

  const canContinue =
    isValid &&
    Boolean(pricing) &&
    !pricingLoading &&
    !pricingError &&
    validDesignMethod &&
    !isAdmin;

  return (
    <div className="min-h-screen bg-background">

      {/* BREADCRUMBS */}

      <div className="border-b border-line
        bg-white">

        <div className="page-container
          flex flex-wrap items-center gap-2
          py-4 text-xs text-muted">

          <Link
            to="/"
            className="hover:text-accent"
          >
            Home
          </Link>

          <ChevronRight size={13} />

          <Link
            to="/products"
            className="hover:text-accent"
          >
            Products
          </Link>

          {division && (
            <>
              <ChevronRight size={13} />

              <Link
                to={`/products?division=${division.slug}`}
                className="hover:text-accent"
              >
                {division.name}
              </Link>
            </>
          )}

          <ChevronRight size={13} />

          <span className="font-medium text-primary">
            {product.name}
          </span>
        </div>
      </div>

      {/* MAIN PRODUCT CONFIGURATION */}

      <section className="page-container py-7
        sm:py-10">

        <div className="grid items-start
          gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">

          {/* LEFT COLUMN */}

          <div className="min-w-0 space-y-5">

            <ProductOverview
              product={product}
            />

            <VolumeDiscounts
              discounts={product.discounts}
              quantity={configuration.quantity}
            />

            <div className="rounded-xl border
              border-line bg-white p-5">

              <div className="flex items-center gap-2">
                <ShieldCheck
                  size={21}
                  className="text-accent"
                />

                <h3 className="font-semibold text-ink">
                  Our printing process
                </h3>
              </div>

              <div className="mt-5 space-y-4">

                {[
                  {
                    title: "Configure your product",
                    description:
                      "Choose dimensions, materials and quantity.",
                  },
                  {
                    title: "Personalise your artwork",
                    description:
                      "Create a design or upload your own artwork.",
                  },
                  {
                    title: "Place your order",
                    description:
                      "Review the configuration and complete payment.",
                  },
                  {
                    title: "Review your digital proof",
                    description:
                      "Approve your artwork before production, where required.",
                  },
                  {
                    title: "Production and delivery",
                    description:
                      "Your approved order is prepared for manufacturing.",
                  },
                ].map((step, index) => (
                  <div
                    key={step.title}
                    className="flex gap-3"
                  >
                    <div className="flex h-8 w-8
                      shrink-0 items-center
                      justify-center rounded-full
                      bg-primary-light text-sm
                      font-semibold text-primary">

                      {index + 1}
                    </div>

                    <div>
                      <p className="text-sm
                        font-medium text-ink">

                        {step.title}
                      </p>

                      <p className="mt-1 text-xs
                        leading-relaxed text-muted">

                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}

          <div className="min-w-0 space-y-5">

            <div className="rounded-xl border
              border-line bg-white p-5 sm:p-6">

              <div className="flex flex-wrap
                items-center justify-between gap-3">

                <div>
                  <p className="text-xs font-semibold
                    uppercase tracking-wider
                    text-accent">

                    Personalise your order
                  </p>

                  <h2 className="mt-2 text-xl
                    font-bold text-primary">

                    Configure your product
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    resetConfiguration(product)
                  }
                  className="flex items-center
                    gap-2 text-xs text-muted
                    hover:text-accent"
                >
                  <RotateCcw size={15} />
                  Reset
                </button>
              </div>

              <div className="mt-6 space-y-6
                divide-y divide-line">

                <MaterialSelector
                  materials={product.materials}
                  value={configuration.materialId}
                  error={validationErrors.materialId}
                  onChange={(materialId) =>
                    handleUpdate({ materialId })
                  }
                />

                <div className="pt-6">
                  <DimensionSelector
                    dimensions={product.dimensions}
                    width={configuration.widthMm}
                    height={configuration.heightMm}
                    errors={validationErrors}
                    onChange={handleUpdate}
                  />
                </div>

                <div className="pt-6">
                  <QuantitySelector
                    value={configuration.quantity}
                    minimum={Number(
                      product.minimum_quantity || 1
                    )}
                    maximum={Number(
                      product.maximum_quantity ||
                        10000
                    )}
                    error={validationErrors.quantity}
                    onChange={(quantity) =>
                      handleUpdate({ quantity })
                    }
                  />
                </div>

                {product.options.length > 0 && (
                  <div className="pt-6">
                    <DynamicOptions
                      options={product.options}
                      selectedOptions={
                        configuration.options
                      }
                      onChange={handleOptionChange}
                      errors={validationErrors}
                      currency={currency}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* PRICE SUMMARY */}

            <PriceSummary
              pricing={pricing}
              loading={pricingLoading}
              error={pricingError}
              isValid={isValid}
              onRetry={retryPricing}
            />

            {/* ARTWORK METHOD */}

            <div className="rounded-xl border
              border-line bg-white p-5 sm:p-6">

              <DesignMethodSelector
                product={product}
                value={configuration.designMethod}
                onChange={(designMethod) =>
                  handleUpdate({ designMethod })
                }
              />

              {product.supports_variable_data && (
                <div className="mt-5 flex
                  items-start gap-2 rounded-lg
                  bg-primary-light p-4
                  text-xs text-primary">

                  <Info
                    size={17}
                    className="shrink-0"
                  />

                  <p>
                    This product supports bulk
                    personalisation using CSV data.
                    Participant names, numbers and
                    other variable fields can be
                    configured during the artwork
                    workflow.
                  </p>
                </div>
              )}

              {isAdmin && (
                <p className="mt-4 rounded-lg
                  bg-background p-3
                  text-xs text-muted">

                  You are viewing this product as an
                  administrator. Customer ordering is
                  available through a customer account.
                </p>
              )}

              <div className="mt-6">

                <Button
                  fullWidth
                  size="lg"
                  disabled={!canContinue}
                  onClick={handleContinue}
                >
                  {configuration.designMethod === "upload"
                    ? "Continue to artwork upload"
                    : configuration.designMethod === "template"
                    ? "Choose a template"
                    : "Personalise your design"}

                  <ArrowRight size={18} />
                </Button>

                {!isAuthenticated && (
                  <p className="mt-3 text-center
                    text-xs text-muted">

                    Sign in or create an account
                    to continue with your artwork.
                  </p>
                )}
              </div>
            </div>

            {/* ORDER INFORMATION */}

            <div className="rounded-lg
              bg-primary-light p-4">

              <p className="text-xs leading-relaxed
                text-primary">

                {product.requires_proof
                  ? "Your artwork must be approved before production begins."
                  : "Your artwork will be prepared according to the selected product specifications."}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}