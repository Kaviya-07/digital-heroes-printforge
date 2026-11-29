
import { parse } from "csv-parse/sync";
import { TextDecoder } from "node:util";

import ApiError from "./ApiError.js";

const MAX_ROWS = 1000;
const MAX_COLUMNS = 50;
const MAX_CELL_LENGTH = 2000;

export const parseCSV = buffer => {

  let records;

  try {

    const content = new TextDecoder(
      "utf-8",
      { fatal: true }
    ).decode(buffer);

    if (content.includes("\u0000")) {
      throw new Error("Invalid CSV content");
    }

    records = parse(content, {

      bom: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: false,
      max_record_size: 20000,
      to: MAX_ROWS + 2,

    });

  } catch {

    throw new ApiError(
      400,
      "Invalid CSV format or encoding"
    );

  }

  if (records.length < 2) {

    throw new ApiError(
      400,
      "CSV must contain headers and data rows"
    );

  }

  const headers = records[0].map(
    value => String(value).trim()
  );

  if (
    headers.length > MAX_COLUMNS ||
    headers.some(
      value =>
        !value ||
        value.length > 100 ||
        ["__proto__", "constructor", "prototype"]
          .includes(value)
    )
  ) {

    throw new ApiError(
      400,
      "Invalid CSV column headers"
    );

  }

  if (new Set(headers).size !== headers.length) {

    throw new ApiError(
      400,
      "Duplicate CSV column headers"
    );

  }

  const dataRows = records.slice(1);

  if (dataRows.length > MAX_ROWS) {

    throw new ApiError(
      400,
      "Maximum 1000 CSV rows are allowed"
    );

  }

  const rows = dataRows.map((record, index) => {

    if (record.some(
      value => value.length > MAX_CELL_LENGTH
    )) {

      throw new ApiError(
        400,
        `CSV record ${index + 1} contains oversized values`
      );

    }

    const rowData = Object.fromEntries(

      headers.map((header, columnIndex) => [
        header,
        String(record[columnIndex] ?? ""),
      ])

    );

    return {
      rowNumber: index + 1,
      rowData,
    };

  });

  return {
    headers,
    rows,
    totalRows: rows.length,
  };

};
