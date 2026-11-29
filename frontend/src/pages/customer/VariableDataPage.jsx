import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  RefreshCw,
  FileSpreadsheet,
  AlertCircle,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import CsvUploader from
  "../../components/variable-data/CsvUploader";

import ColumnMapping from
  "../../components/variable-data/ColumnMapping";

import ValidationSummary from
  "../../components/variable-data/ValidationSummary";

import VariableDataTable from
  "../../components/variable-data/VariableDataTable";

import VariableDataHistory from
  "../../components/variable-data/VariableDataHistory";

import {
  getPlaceholders,
  uploadVariableData,
  getVariableDataJobs,
  getVariableDataJob,
} from "../../services/variableData.service";

import {
  parseCsvFile,
  createAutomaticMapping,
  downloadCsvTemplate,
} from "../../utils/csvUtils";

function getError(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    "Something went wrong."
  );
}

function normalizeJobs(result) {
  const jobs = Array.isArray(result)
    ? result
    : result?.jobs || result?.items || [];

  return [...jobs].sort(
    (a, b) =>
      new Date(b.created_at) -
      new Date(a.created_at)
  );
}

export default function VariableDataPage() {
  const { orderItemId } = useParams();

  return (
    <VariableDataWorkspace
      key={orderItemId}
      orderItemId={orderItemId}
    />
  );
}

function VariableDataWorkspace({ orderItemId }) {
  const fileRequest = useRef(0);
  const jobRequest = useRef(0);

  const [metadata, setMetadata] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);

  const [file, setFile] = useState(null);
  const [csvData, setCsvData] = useState(null);
  const [mapping, setMapping] = useState({});

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [parsing, setParsing] = useState(false);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const [revision, setRevision] = useState(0);

  const placeholders = Array.isArray(metadata)
    ? metadata
    : metadata?.placeholders || [];

  const orderItem =
    metadata?.orderItem ||
    metadata?.order_item ||
    metadata?.item ||
    {};

  const requiredRows =
    metadata?.requiredRows ??
    metadata?.quantity ??
    orderItem.quantity ??
    null;

  const orderStatus =
    metadata?.orderStatus ||
    orderItem.orders?.status ||
    metadata?.order?.status;

  const canUpload =
    metadata?.canUpload !== false &&
    (!orderStatus ||
      ["order", "artwork"].includes(orderStatus));

  const busy = uploading || parsing;

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const [placeholderResult, jobResult] =
          await Promise.all([
            getPlaceholders(orderItemId),
            getVariableDataJobs(orderItemId),
          ]);

        if (!active) return;

        const list = normalizeJobs(jobResult);

        setMetadata(placeholderResult);
        setJobs(list);

        setSelectedJob((previous) =>
          list.find((job) => job.id === previous?.id) ||
          list[0] ||
          null
        );
      } catch (error) {
        if (active) {
          setError(getError(error));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [orderItemId, revision]);

  async function handleFileSelect(selectedFile) {
    if (busy || !canUpload) return;

    const request = ++fileRequest.current;

    setFormError("");
    setNotice("");
    setFile(null);
    setCsvData(null);
    setMapping({});
    setParsing(true);

    try {
      const parsed = await parseCsvFile(selectedFile);

      if (request !== fileRequest.current) return;

      setFile(selectedFile);
      setCsvData(parsed);

      setMapping(
        createAutomaticMapping(
          placeholders,
          parsed.headers
        )
      );
    } catch (error) {
      if (request === fileRequest.current) {
        setFormError(getError(error));
      }
    } finally {
      if (request === fileRequest.current) {
        setParsing(false);
      }
    }
  }

  function removeFile() {
    fileRequest.current += 1;

    setFile(null);
    setCsvData(null);
    setMapping({});
    setFormError("");
    setParsing(false);
  }

  function handleMappingChange(fieldKey, column) {
    setMapping((previous) => ({
      ...previous,
      [fieldKey]: column,
    }));
  }

  const missingFields = placeholders.filter(
    (field) =>
      field.is_required &&
      !field.default_value &&
      !mapping[field.field_key]
  );

  const unsupportedFields = placeholders.filter(
    (field) => field.field_type === "image"
  );

  async function handleUpload() {
    if (
      !file ||
      !csvData ||
      busy ||
      !canUpload ||
      !placeholders.length
    ) {
      return;
    }

    setFormError("");
    setNotice("");

    if (missingFields.length > 0) {
      setFormError(
        "Map all required artwork fields."
      );
      return;
    }

    if (unsupportedFields.length > 0) {
      setFormError(
        "Image placeholders are not supported by CSV uploads."
      );
      return;
    }

    const fieldMapping = Object.fromEntries(
      Object.entries(mapping).filter(
        ([, column]) => Boolean(column)
      )
    );

    setUploading(true);

    // Invalidate an earlier job selection request.
    jobRequest.current += 1;

    try {
      const result = await uploadVariableData(
        orderItemId,
        file,
        fieldMapping
      );

      const job =
        result?.job ||
        result?.variableDataJob ||
        result;

      if (!job?.id) {
        throw new Error(
          "The server returned an unexpected upload response. Refresh the upload history before trying again."
        );
      }

      setSelectedJob(job);

      setJobs((previous) => [
        job,
        ...previous.filter(
          (item) => item.id !== job.id
        ),
      ]);

      setNotice(
        job.status === "validated"
          ? "CSV uploaded and validated successfully."
          : "CSV uploaded. Review the validation results."
      );

      removeFile();

      setRevision((value) => value + 1);
    } catch (error) {
      setFormError(getError(error));
    } finally {
      setUploading(false);
    }
  }

  async function selectJob(jobId) {
    if (uploading) return;

    const request = ++jobRequest.current;

    setFormError("");

    try {
      const result = await getVariableDataJob(jobId);

      if (request !== jobRequest.current) return;

      setSelectedJob(
        result?.job || result
      );
    } catch (error) {
      if (request === jobRequest.current) {
        setFormError(getError(error));
      }
    }
  }

  if (loading) {
    return (
      <Loader message="Loading personalisation data..." />
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border
        border-line bg-white p-6">

        <AlertCircle
          size={32}
          className="text-danger"
        />

        <p className="mt-3 text-danger">
          {error}
        </p>

        <Button
          className="mt-4"
          variant="outline"
          onClick={() =>
            setRevision((value) => value + 1)
          }
        >
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <Link
        to="/account/orders"
        className="inline-flex items-center
          gap-2 text-sm font-medium text-accent"
      >
        <ArrowLeft size={17} />
        Back to orders
      </Link>

      <div className="flex flex-wrap
        items-start justify-between gap-4">

        <div>
          <h1 className="text-3xl
            font-bold text-primary">

            Bulk personalisation
          </h1>

          <p className="mt-2 text-muted">
            Manage personalised data for your order.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={busy}
          onClick={() =>
            setRevision((value) => value + 1)
          }
        >
          <RefreshCw size={17} />
          Refresh
        </Button>
      </div>

      <div className="flex flex-wrap
        items-center justify-between gap-4
        rounded-xl border border-line
        bg-white p-5">

        <div>
          <p className="text-xs text-muted">
            Product
          </p>

          <h2 className="mt-1 text-lg
            font-semibold text-primary">

            {orderItem.product_name ||
              metadata?.productName ||
              "Personalised product"}
          </h2>
        </div>

        <div>
          <p className="text-xs text-muted">
            Required CSV rows
          </p>

          <p className="mt-1 text-2xl
            font-bold text-primary">

            {requiredRows ?? "—"}
          </p>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-lg bg-accent-light
            p-4 text-sm text-accent"
        >
          {notice}
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50
            p-4 text-sm text-danger"
        >
          {formError}
        </div>
      )}

      {placeholders.length === 0 ? (
        <div className="rounded-xl border
          border-line bg-white p-8 text-center">

          <FileSpreadsheet
            size={36}
            className="mx-auto text-muted"
          />

          <h2 className="mt-4 font-semibold text-primary">
            No variable-data fields available
          </h2>

          <p className="mt-2 text-sm text-muted">
            This artwork does not currently contain
            personalisation placeholders.
          </p>
        </div>
      ) : (
        <>
          {!canUpload && (
            <div className="rounded-lg bg-amber-50
              p-4 text-sm text-amber-800">

              CSV uploads are locked for the
              current artwork or order stage.
            </div>
          )}

          {unsupportedFields.length > 0 && (
            <div className="rounded-lg bg-amber-50
              p-4 text-sm text-amber-800">

              This design contains image placeholders.
              CSV-based image personalisation is not
              currently supported.
            </div>
          )}

          <CsvUploader
            file={file}
            disabled={busy || !canUpload}
            onFileSelect={handleFileSelect}
            onRemove={removeFile}
            onDownloadTemplate={() =>
              downloadCsvTemplate(placeholders)
            }
          />

          {parsing && (
            <Loader message="Reading CSV file..." />
          )}

          {csvData && (
            <>
              <div className="rounded-lg
                border border-line bg-white p-4">

                <p className="font-medium text-primary">
                  {csvData.rowCount} data rows detected
                </p>

                <p className="mt-1 text-xs text-muted">
                  {csvData.headers.length} columns
                </p>

                {requiredRows !== null &&
                  csvData.rowCount !== Number(requiredRows) && (
                    <p className="mt-2 text-sm text-danger">
                      The CSV row count does not match
                      the purchased quantity.
                    </p>
                  )}
              </div>

              <ColumnMapping
                placeholders={placeholders}
                headers={csvData.headers}
                mapping={mapping}
                onChange={handleMappingChange}
                disabled={busy || !canUpload}
              />

              <section className="overflow-hidden
                rounded-xl border border-line bg-white">

                <h2 className="border-b
                  border-line p-4 font-semibold
                  text-primary">

                  CSV preview — First 5 rows
                </h2>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">

                    <thead className="bg-background">
                      <tr>
                        {csvData.headers.map((header) => (
                          <th
                            key={header}
                            className="whitespace-nowrap p-3"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-line">
                      {csvData.previewRows.map(
                        (row, index) => (
                          <tr key={index}>
                            {row.map((value, cellIndex) => (
                              <td
                                key={cellIndex}
                                className="p-3"
                              >
                                {value || "—"}
                              </td>
                            ))}
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <Button
                fullWidth
                loading={uploading}
                disabled={
                  busy ||
                  !canUpload ||
                  missingFields.length > 0 ||
                  unsupportedFields.length > 0
                }
                onClick={handleUpload}
              >
                <FileSpreadsheet size={18} />
                Upload & validate CSV
              </Button>
            </>
          )}
        </>
      )}

      {selectedJob && (
        <>
          <ValidationSummary
            job={selectedJob}
            requiredRows={requiredRows}
          />

          <VariableDataTable
            key={`${selectedJob.id}-${revision}`}
            jobId={selectedJob.id}
            totalRows={selectedJob.total_rows}
          />
        </>
      )}

      <VariableDataHistory
        jobs={jobs}
        selectedId={selectedJob?.id}
        onSelect={selectJob}
      />
    </div>
  );
}