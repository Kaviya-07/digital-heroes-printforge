import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  calculatePrice,
} from "../services/product.service";

import {
  buildPricingPayload,
  validateConfiguration,
} from "../utils/productConfiguration";

export default function useProductPricing(
  product,
  configuration
) {
  const [result, setResult] = useState(null);
  const [completedKey, setCompletedKey] =
    useState("");

  const [error, setError] = useState("");
  const [retryCount, setRetryCount] =
    useState(0);

  const validationErrors = useMemo(() => {
    if (!product || !configuration) {
      return {};
    }

    return validateConfiguration(
      product,
      configuration
    );
  }, [product, configuration]);

  const isValid =
    Boolean(product && configuration) &&
    Object.keys(validationErrors).length === 0;

  const requestKey = useMemo(() => {
    if (!isValid) return "";

    return JSON.stringify(
      buildPricingPayload(configuration)
    );
  }, [configuration, isValid]);

  const calculationKey =
    `${requestKey}:${retryCount}`;

  useEffect(() => {
    if (!requestKey) return;

    let active = true;

    const timer = setTimeout(async () => {
      try {
        const payload = JSON.parse(requestKey);

        const response = await calculatePrice(
          payload
        );

        if (!active) return;

        setResult(response);
        setError("");
        setCompletedKey(calculationKey);
      } catch (err) {
        if (!active) return;

        setResult(null);

        setError(
          err.response?.data?.message ||
          "Unable to calculate the price."
        );

        setCompletedKey(calculationKey);
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [requestKey, calculationKey]);

  const isCurrent =
    Boolean(requestKey) &&
    completedKey === calculationKey;

  return {
    result: isCurrent ? result : null,

    pricing: isCurrent
      ? result?.pricing || result
      : null,

    loading: isValid && !isCurrent,

    error: isCurrent ? error : "",

    validationErrors,
    isValid,

    retry: () =>
      setRetryCount((value) => value + 1),
  };
}