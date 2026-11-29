import {
  useEffect,
  useState,
} from "react";

import {
  getErrorMessage,
} from "../utils/checkoutUtils";

export default function useAccountData(
  fetcher,
  dependencies = []
) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const result = await fetcher();

        if (active) {
          setData(result);
        }
      } catch (error) {
        if (active) {
          setError(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };

    // The caller supplies the request dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencies, revision]);

  function reload() {
    setRevision((value) => value + 1);
  }

  return {
    data,
    loading,
    error,
    reload,
    setData,
  };
}