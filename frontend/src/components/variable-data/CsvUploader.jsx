import { useRef, useState } from "react";

import {
  UploadCloud,
  FileSpreadsheet,
  X,
  Download,
} from "lucide-react";

import Button from "../common/Button";

export default function CsvUploader({
  file,
  onFileSelect,
  onRemove,
  onDownloadTemplate,
  disabled = false,
}) {
  const inputRef = useRef(null);

  const [dragging, setDragging] = useState(false);

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);

    if (disabled) return;

    const selected = event.dataTransfer.files[0];

    if (selected) {
      onFileSelect(selected);
    }
  }

  return (
    <section className="rounded-xl border
      border-line bg-white p-5">

      <div className="flex flex-wrap
        items-center justify-between gap-3">

        <div>
          <h2 className="text-lg font-semibold text-primary">
            Upload personalisation data
          </h2>

          <p className="mt-1 text-sm text-muted">
            Upload one CSV row for each purchased item.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onDownloadTemplate}
        >
          <Download size={16} />
          Download template
        </Button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        disabled={disabled}
        className="hidden"
        onChange={(event) => {
          const selected = event.target.files[0];

          if (selected) {
            onFileSelect(selected);
          }

          event.target.value = "";
        }}
      />

      {file ? (
        <div className="mt-5 flex items-center
          gap-4 rounded-lg border
          border-line bg-background p-4">

          <FileSpreadsheet
            size={32}
            className="shrink-0 text-accent"
          />

          <div className="min-w-0 flex-1">
            <p className="break-all font-medium text-primary">
              {file.name}
            </p>

            <p className="mt-1 text-xs text-muted">
              {(file.size / 1024).toFixed(1)} KB
            </p>
          </div>

          <Button
            variant="ghost"
            disabled={disabled}
            onClick={onRemove}
            aria-label="Remove file"
          >
            <X size={20} />
          </Button>
        </div>
      ) : (
        <div
          onDragOver={(event) => {
            event.preventDefault();

            if (!disabled) {
              setDragging(true);
            }
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`mt-5 rounded-xl border-2
            border-dashed p-10 text-center ${
              dragging
                ? "border-accent bg-accent-light"
                : "border-line bg-background"
            }`}
        >
          <UploadCloud
            size={42}
            className="mx-auto text-accent"
          />

          <h3 className="mt-4 font-semibold text-primary">
            Drag and drop your CSV file
          </h3>

          <p className="mt-2 text-sm text-muted">
            CSV format · Maximum 2 MB · 1,000 rows
          </p>

          <Button
            className="mt-5"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            Browse files
          </Button>
        </div>
      )}
    </section>
  );
}