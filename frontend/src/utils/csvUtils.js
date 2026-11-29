import Papa from "papaparse";

export const MAX_CSV_SIZE = 2 * 1024 * 1024;
export const MAX_CSV_ROWS = 1000;

export function validateCsvFile(file) {
  if (!file) {
    throw new Error("Please select a CSV file.");
  }

  if (!file.name.toLowerCase().endsWith(".csv")) {
    throw new Error("Only CSV files are supported.");
  }

  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }

  if (file.size > MAX_CSV_SIZE) {
    throw new Error("CSV file must not exceed 2 MB.");
  }
}

export async function parseCsvFile(file) {
  validateCsvFile(file);

  const buffer = await file.arrayBuffer();

  const content = new TextDecoder(
    "utf-8",
    { fatal: true }
  ).decode(buffer);

  const result = Papa.parse(content, {
    delimiter: ",",
    header: false,
    skipEmptyLines: "greedy",
    dynamicTyping: false,
  });

  if (result.errors.length > 0) {
    throw new Error(
      result.errors[0].message ||
      "Invalid CSV format."
    );
  }

  if (result.data.length < 2) {
    throw new Error(
      "CSV must contain headers and at least one data row."
    );
  }

  const headers = result.data[0].map(
    (header) => String(header).trim()
  );

  if (headers.some((header) => !header)) {
    throw new Error("CSV contains empty column names.");
  }

  if (new Set(headers).size !== headers.length) {
    throw new Error("CSV contains duplicate column names.");
  }

  if (headers.length > 50) {
    throw new Error("CSV cannot exceed 50 columns.");
  }

  const forbiddenHeaders = [
    "__proto__",
    "constructor",
    "prototype",
  ];

  if (
    headers.some((header) =>
      forbiddenHeaders.includes(header)
    )
  ) {
    throw new Error("CSV contains an invalid column name.");
  }

  const rows = result.data.slice(1);

  if (rows.length > MAX_CSV_ROWS) {
    throw new Error("CSV cannot exceed 1,000 data rows.");
  }

  if (
    rows.some((row) => row.length !== headers.length)
  ) {
    throw new Error(
      "All CSV rows must have the same number of columns."
    );
  }

  return {
    headers,
    rowCount: rows.length,
    previewRows: rows.slice(0, 5),
  };
}

function normalizeField(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function createAutomaticMapping(
  placeholders,
  headers
) {
  return Object.fromEntries(
    placeholders.map((field) => {
      const match = headers.find(
        (header) =>
          normalizeField(header) ===
            normalizeField(field.field_key) ||
          normalizeField(header) ===
            normalizeField(field.field_label)
      );

      return [field.field_key, match || ""];
    })
  );
}

export function downloadCsvTemplate(placeholders) {
  if (!placeholders.length) return;

  const headers = placeholders.map(
    (field) => field.field_key
  );

  const csv = Papa.unparse([headers]);

  const blob = new Blob(
    ["\uFEFF", csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "printforge-personalisation-template.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}