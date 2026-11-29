import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function Pagination({
  page,
  totalPages,
  onChange,
}) {
  if (totalPages <= 1) return null;

  const start = Math.max(
    1,
    Math.min(page - 2, totalPages - 4)
  );

  const end = Math.min(totalPages, start + 4);

  const pages = Array.from(
    { length: end - start + 1 },
    (_, index) => start + index
  );

  return (
    <nav
      aria-label="Product pagination"
      className="mt-8 flex flex-wrap items-center
        justify-center gap-2"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="flex h-10 w-10 items-center
          justify-center rounded-lg border
          border-line bg-white disabled:opacity-40"
        aria-label="Previous page"
      >
        <ChevronLeft size={18} />
      </button>

      {start > 1 && (
        <span className="px-1 text-muted">...</span>
      )}

      {pages.map((pageNumber) => (
        <button
          key={pageNumber}
          type="button"
          aria-current={
            page === pageNumber ? "page" : undefined
          }
          onClick={() => onChange(pageNumber)}
          className={`flex h-10 w-10 items-center
            justify-center rounded-lg border
            text-sm font-medium ${
              page === pageNumber
                ? "border-primary bg-primary text-white"
                : "border-line bg-white text-ink hover:bg-background"
            }`}
        >
          {pageNumber}
        </button>
      ))}

      {end < totalPages && (
        <span className="px-1 text-muted">...</span>
      )}

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="flex h-10 w-10 items-center
          justify-center rounded-lg border
          border-line bg-white disabled:opacity-40"
        aria-label="Next page"
      >
        <ChevronRight size={18} />
      </button>
    </nav>
  );
}