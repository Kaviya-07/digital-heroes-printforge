import { useEffect, useState } from "react";

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from "lucide-react";

import Button from "../../common/Button";
import Loader from "../../common/Loader";

import {
  getSalesSummary,
} from "../../../services/adminSales.service";

const inputClass =
  "w-full rounded-lg border border-line " +
  "bg-white px-3 py-2.5 text-sm " +
  "outline-none focus:border-accent";

export default function SalesDirectory({
  title,
  description,
  fetchRecords,
  columns,
  filters,
  stats,
}) {
  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({
    items: [],
    total: 0,
    totalPages: 0,
  });

  const [summary, setSummary] = useState({});
  const [summaryError, setSummaryError] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    getSalesSummary()
      .then((data) => {
        if (active) {
          setSummary(data);
          setSummaryError("");
        }
      })
      .catch(() => {
        if (active) {
          setSummaryError(
            "Unable to load summary statistics."
          );
        }
      });

    return () => {
      active = false;
    };
  }, [revision]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    fetchRecords({
      page,
      limit: 10,
      search: keyword,
      status,
    })
      .then((data) => {
        if (active) {
          setResult(data);
        }
      })
      .catch((error) => {
        if (active) {
          setError(
            error.response?.data?.message ||
            "Unable to load records."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    page,
    keyword,
    status,
    revision,
    fetchRecords,
  ]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setKeyword(search.trim());
  }

  function clearFilters() {
    setSearch("");
    setKeyword("");
    setStatus("");
    setPage(1);
  }

  return (
    <div className="space-y-5">

      <div className="flex flex-wrap items-start
        justify-between gap-3">

        <div>
          <h1 className="text-3xl font-bold text-primary">
            {title}
          </h1>

          <p className="mt-1 text-sm text-muted">
            {description}
          </p>
        </div>

        <Button
          variant="outline"
          disabled={loading}
          onClick={() =>
            setRevision((value) => value + 1)
          }
        >
          <RefreshCw size={16} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3
        sm:grid-cols-3">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.key}
              className="rounded-xl border
                border-line bg-white p-5"
            >
              <Icon
                size={22}
                className="mb-3 text-accent"
              />

              <p className="text-sm text-muted">
                {stat.label}
              </p>

              <p className="mt-1 text-3xl
                font-bold text-primary">
                {summary[stat.key] ?? "—"}
              </p>
            </div>
          );
        })}
      </div>

      {summaryError && (
        <p className="text-sm text-amber-700">
          {summaryError}
        </p>
      )}

      <form
        onSubmit={handleSearch}
        className="flex flex-wrap items-center
          gap-3 rounded-xl border border-line
          bg-white p-4"
      >
        <div className="relative min-w-48 flex-1">

          <Search
            size={17}
            className="absolute left-3 top-3 text-muted"
          />

          <input
            aria-label="Search records"
            value={search}
            maxLength={100}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search records..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="w-full sm:w-48">

          <select
            aria-label="Filter records"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">All records</option>

            {filters.map((filter) => (
              <option
                key={filter.value}
                value={filter.value}
              >
                {filter.label}
              </option>
            ))}
          </select>
        </div>

        <Button type="submit">
          Search
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={clearFilters}
        >
          Clear
        </Button>
      </form>

      {loading ? (
        <Loader message="Loading records..." />
      ) : error ? (
        <div className="rounded-xl border
          border-red-200 bg-red-50 p-5">

          <p role="alert" className="text-danger">
            {error}
          </p>

          <Button
            variant="outline"
            className="mt-3"
            onClick={() =>
              setRevision((value) => value + 1)
            }
          >
            Retry
          </Button>
        </div>
      ) : (
        <section className="overflow-hidden
          rounded-xl border border-line bg-white">

          <div className="border-b border-line
            px-5 py-3 text-sm text-muted">

            {result.total} records found
          </div>

          {result.items.length === 0 ? (
            <div className="py-16 text-center">

              <Inbox
                size={38}
                className="mx-auto mb-3 text-muted"
              />

              <h3 className="font-semibold">
                No records found
              </h3>

              <p className="mt-1 text-sm text-muted">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full text-left
                text-sm">

                <thead className="bg-background
                  text-xs uppercase text-muted">

                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column.key}
                        scope="col"
                        className="whitespace-nowrap
                          px-5 py-3 font-medium"
                      >
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y
                  divide-line">

                  {result.items.map((record) => (
                    <tr
                      key={record.id}
                      className="hover:bg-background"
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className="px-5 py-4"
                        >
                          {column.render
                            ? column.render(record)
                            : record[column.key] ?? "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center
            justify-between gap-3 border-t
            border-line px-5 py-4">

            <span className="text-sm text-muted">
              Page {page} of{" "}
              {Math.max(result.totalPages, 1)}
            </span>

            <div className="flex gap-2">

              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() =>
                  setPage((value) => value - 1)
                }
              >
                <ChevronLeft size={16} />
                Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={
                  page >= result.totalPages
                }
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
      )}
    </div>
  );
}