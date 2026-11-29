import {
  Pencil,
  PackageOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import Button from "../../common/Button";

export function CatalogueStatus({ active }) {
  return (
    <span
      className={`inline-flex items-center
        gap-1.5 rounded-md px-2.5 py-1
        text-xs font-medium ${
          active
            ? "bg-accent-light text-accent"
            : "bg-slate-100 text-slate-600"
        }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active
            ? "bg-accent"
            : "bg-slate-400"
        }`}
      />

      {active ? "Active" : "Inactive"}
    </span>
  );
}

export default function CatalogueTable({
  columns,
  records = [],
  onEdit,
  page = 1,
  pageSize = 10,
  onPageChange,
}) {
  const totalPages = Math.max(
    1,
    Math.ceil(records.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const start = (currentPage - 1) * pageSize;

  const visibleRecords = records.slice(
    start,
    start + pageSize
  );

  return (
    <section className="overflow-hidden
      rounded-xl border border-line bg-white">

      {records.length === 0 ? (
        <div className="py-16 text-center">

          <PackageOpen
            size={38}
            className="mx-auto text-muted"
          />

          <h3 className="mt-4 font-semibold text-primary">
            No records found
          </h3>

          <p className="mt-2 text-sm text-muted">
            Add a new record or change the filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">

          <table className="w-full whitespace-nowrap
            text-left text-sm">

            <thead className="border-b
              border-line bg-background">

              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    className="px-4 py-3.5
                      text-xs font-medium text-muted"
                  >
                    {column.label}
                  </th>
                ))}

                <th className="px-4 py-3.5
                  text-xs font-medium text-muted">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-line">

              {visibleRecords.map((record) => (
                <tr
                  key={record.id}
                  className="hover:bg-background"
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className="px-4 py-4"
                    >
                      {column.render
                        ? column.render(record)
                        : record[column.key] ?? "—"}
                    </td>
                  ))}

                  <td className="px-4 py-4">

                    <button
                      type="button"
                      onClick={() => onEdit(record)}
                      className="inline-flex
                        items-center gap-2
                        text-sm font-medium text-accent"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center
        justify-between gap-3 border-t
        border-line p-4">

        <p className="text-xs text-muted">
          {records.length === 0
            ? "0 records"
            : `Showing ${start + 1}–${Math.min(
                start + pageSize,
                records.length
              )} of ${records.length}`}
        </p>

        <div className="flex items-center gap-2">

          <Button
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() =>
              onPageChange(currentPage - 1)
            }
          >
            <ChevronLeft size={16} />
          </Button>

          <span className="text-sm text-muted">
            {currentPage} / {totalPages}
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() =>
              onPageChange(currentPage + 1)
            }
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </section>
  );
}