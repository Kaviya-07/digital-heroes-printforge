import {
  FileSpreadsheet,
  ChevronRight,
} from "lucide-react";

const statusStyles = {
  uploaded: "bg-background text-muted",
  validating: "bg-blue-50 text-blue-700",
  validated: "bg-accent-light text-accent",
  validation_failed: "bg-red-50 text-danger",
  processing: "bg-blue-50 text-blue-700",
  completed: "bg-accent-light text-accent",
  failed: "bg-red-50 text-danger",
  cancelled: "bg-background text-muted",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-GB");
}

export default function VariableDataHistory({
  jobs,
  selectedId,
  onSelect,
}) {
  return (
    <section className="rounded-xl border
      border-line bg-white p-5">

      <h2 className="text-lg font-semibold text-primary">
        CSV upload history
      </h2>

      <p className="mt-1 text-sm text-muted">
        View previous uploads and processing results.
      </p>

      {jobs.length === 0 ? (
        <div className="py-10 text-center">

          <FileSpreadsheet
            size={36}
            className="mx-auto text-muted"
          />

          <p className="mt-3 text-sm text-muted">
            No CSV files uploaded yet.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">

          {jobs.map((job) => (
            <button
              key={job.id}
              type="button"
              onClick={() => onSelect(job.id)}
              className={`w-full rounded-lg
                border p-4 text-left ${
                  selectedId === job.id
                    ? "border-accent bg-accent-light"
                    : "border-line hover:bg-background"
                }`}
            >
              <div className="flex flex-wrap
                items-center gap-3">

                <FileSpreadsheet
                  size={26}
                  className="shrink-0 text-accent"
                />

                <div className="min-w-40 flex-1">

                  <p className="break-all font-medium
                    text-primary">

                    {job.original_file_name}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {job.total_rows || 0} rows
                    {" · "}
                    {formatDate(job.created_at)}
                  </p>
                </div>

                <span
                  className={`rounded-md px-3 py-1
                    text-xs capitalize ${
                      statusStyles[job.status] ||
                      "bg-background text-muted"
                    }`}
                >
                  {String(job.status || "uploaded")
                    .replaceAll("_", " ")}
                </span>

                <ChevronRight
                  size={18}
                  className="text-muted"
                />
              </div>

              {["processing", "completed"].includes(
                job.status
              ) && (
                <div className="mt-4">

                  <div className="flex justify-between
                    text-xs text-muted">

                    <span>Processing progress</span>

                    <span>
                      {job.processed_rows || 0}
                      {" / "}
                      {job.total_rows || 0}
                    </span>
                  </div>

                  <div className="mt-2 h-2
                    overflow-hidden rounded-full
                    bg-white">

                    <div
                      className="h-full rounded-full
                        bg-accent"
                      style={{
                        width: `${
                          Math.min(
                            100,
                            Number(job.processed_rows || 0) /
                            Math.max(
                              1,
                              Number(job.total_rows || 0)
                            ) * 100
                          )
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}