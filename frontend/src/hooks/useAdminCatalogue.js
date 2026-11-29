import {
  useEffect,
  useState,
  useCallback,
} from "react";

import {
  getCatalogue,
  createCatalogue,
  updateCatalogue,
} from "../services/adminCatalogue.service";

function getErrorMessage(error) {
  const response = error.response?.data;

  const issues = Array.isArray(response?.errors)
    ? response.errors
    : [];

  if (issues.length > 0) {
    return issues.map((issue) => {
      const field = Array.isArray(issue.path)
        ? issue.path.join(".")
        : issue.path || "";

      return field
        ? `${field}: ${issue.message}`
        : issue.message;
    }).join("; ");
  }

  return (
    response?.message ||
    error.message ||
    "Unable to process catalogue request."
  );
}

export default function useAdminCatalogue(resource) {
  const [records, setRecords] = useState([]);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [saveError, setSaveError] = useState("");

  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadRecords() {
      setLoading(true);
      setError("");

      try {
        const data = await getCatalogue(resource);

        if (!Array.isArray(data)) {
          throw new Error(
            "Unexpected catalogue response."
          );
        }

        if (active) {
          setRecords(data);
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

    loadRecords();

    return () => {
      active = false;
    };
  }, [resource, revision]);

  const reload = useCallback(() => {
    setRevision((value) => value + 1);
  }, []);

  async function save(payload, id = null) {
    if (saving) return null;

    setSaving(true);
    setSaveError("");

    try {
      const result = id
        ? await updateCatalogue(
            resource,
            id,
            payload
          )
        : await createCatalogue(
            resource,
            payload
          );

      setRecords((previous) => {
        const updated = id
          ? previous.map((record) =>
              record.id === id ? result : record
            )
          : [...previous, result];

        return updated.sort((a, b) =>
          String(a.name || "").localeCompare(
            String(b.name || "")
          )
        );
      });

      return result;
    } catch (error) {
      setSaveError(getErrorMessage(error));
      return null;
    } finally {
      setSaving(false);
    }
  }

  function clearSaveError() {
    setSaveError("");
  }

  return {
    records,
    loading,
    saving,
    error,
    saveError,
    save,
    reload,
    clearSaveError,
  };
}