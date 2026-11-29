import { useEffect, useState } from "react";

import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import Button from "../common/Button";
import Loader from "../common/Loader";

import {
  getVariableDataRows,
} from "../../services/variableData.service";

function displayError(error) {
  if (typeof error === "string") {
    return error;
  }

  return (
    error?.message ||
    JSON.stringify(error)
  );
}

export default function VariableDataTable({
  jobId,
  totalRows,
}) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const limit = 20;

  const totalPages = Math.max(
    1,
    Math.ceil(Number(totalRows || 0) / limit)
  );

  useEffect(() => {
    let active = true;

    async function loadRows() {
      setLoading(true);
      setError("");

      try {
        const result = await getVariableDataRows(
          jobId,
          page,
          limit
        );

        if (active) {
          setRows(
            Array.isArray(result)
              ? result
              : result?.rows || result?.items || []
          );
        }
      } catch (error) {
        if (active) {
          setError(
            error.response?.data?.message ||
            "Unable to retrieve CSV rows."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRows();

    return () => {
      active = false;
    };
  }, [jobId, page, revision]);

  const columns = [
    ...new Set(
      rows.flatMap((row) =>
        Object.keys(row.row_data || {})
      )
    ),
  ];

  return (
    <section className="overflow-hidden rounded-xl
      border border-line bg-white">

      <div className="border-b border-line p-5">
        <h2 className="text-lg font-semibold text-primary">
          CSV validation results
        </h2>

        <p className="mt-1 text-sm text-muted">
          Review uploaded data and validation errors.
        </p>
      </div>

      {loading ? (
        <Loader message="Loading CSV rows..." />
      ) : error ? (
        <div className="p-5">
          <p className="text-danger">{error}</p>

          <Button
            className="mt-3"
            variant="outline"
            onClick={() =>
              setRevision((value) => value + 1)
            }
          >
            Retry
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="p-6 text-center text-muted">
          No rows available.
        </p>
      ) : (
        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-background text-muted">
              <tr>
                <th className="p-3">Row</th>

                {columns.map((column) => (
                  <th
                    key={column}
                    className="whitespace-nowrap p-3"
                  >
                    {column}
                  </th>
                ))}

                <th className="p-3">Validation</th>
                <th className="p-3">Processing</th>
                <th className="p-3">Errors</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-line">

              {rows.map((row) => (
                <tr
                  key={row.id || row.row_number}
                  className="hover:bg-background"
                >
                  <td className="p-3">
                    {row.row_number}
                  </td>

                  {columns.map((column) => (
                    <td
                      key={column}
                      className="max-w-56 break-words p-3"
                    >
                      {String(
                        row.row_data?.[column] ?? ""
                      ) || "—"}
                    </td>
                  ))}

                  <td className="p-3">
                    <span
                      className={`rounded-md px-2
                        py-1 text-xs font-medium ${
                          row.validation_status === "valid"
                            ? "bg-accent-light text-accent"
                            : row.validation_status === "invalid"
                              ? "bg-red-50 text-danger"
                              : "bg-background text-muted"
                        }`}
                    >
                      {row.validation_status}
                    </span>
                  </td>

                  <td className="p-3 capitalize">
                    {row.processing_status || "pending"}
                  </td>

                  <td className="min-w-40 p-3
                    text-xs text-danger">

                    {(row.validation_errors || [])
                      .map(displayError)
                      .join("; ") ||
                      row.error_message ||
                      "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center
        justify-between border-t
        border-line p-4">

        <p className="text-xs text-muted">
          Page {page} of {totalPages}
        </p>

        <div className="flex gap-2">

          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1 || loading}
            onClick={() =>
              setPage((value) => value - 1)
            }
          >
            <ChevronLeft size={16} />
            Previous
          </Button>

          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages || loading}
            onClick={() =>
              setPage((value) => value + 1)
            }
          >
            Next
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </section>
  );
}