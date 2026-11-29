import { useEffect, useState } from "react";

import {
  ShoppingBag,
  Activity,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import DashboardStatCard from
  "../../components/admin/dashboard/DashboardStatCard";

import AdminOrderFilters from
  "../../components/admin/orders/AdminOrderFilters";

import AdminOrderTable from
  "../../components/admin/orders/AdminOrderTable";

import {
  getAdminOrders,
} from "../../services/admin.service";

const initialFilters = {
  search: "",
  status: "",
  paymentStatus: "",
  dateFrom: "",
  dateTo: "",
};

export default function AdminOrdersPage() {
  const [filters, setFilters] =
    useState(initialFilters);

  const [page, setPage] = useState(1);

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [revision, setRevision] = useState(0);

  const limit = 20;

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    const timer = setTimeout(async () => {
      try {
        if (
          filters.dateFrom &&
          filters.dateTo &&
          filters.dateFrom > filters.dateTo
        ) {
          throw new Error("Invalid date range.");
        }

        const data = await getAdminOrders({
          ...filters,
          page,
          limit,
        });

        if (active) {
          setResult(data);
        }
      } catch (error) {
        if (active) {
          setError(
            error.response?.data?.message ||
            error.message ||
            "Unable to retrieve orders."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, page, revision]);

  function updateFilter(key, value) {
    setPage(1);

    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function resetFilters() {
    setFilters({ ...initialFilters });
    setPage(1);
  }

  const stats = result?.stats || {};

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap
        items-start justify-between gap-4">

        <div>
          <h1 className="text-3xl
            font-bold text-primary">

            Order management
          </h1>

          <p className="mt-2 text-sm text-muted">
            Search, review and manage customer orders.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={loading}
          onClick={() =>
            setRevision((value) => value + 1)
          }
        >
          <RefreshCw
            size={17}
            className={
              loading ? "animate-spin" : ""
            }
          />

          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1
        gap-4 sm:grid-cols-3">

        <DashboardStatCard
          title="New orders"
          value={result ? stats.newOrders : "—"}
          icon={ShoppingBag}
          description="Orders awaiting artwork"
          tone="blue"
        />

        <DashboardStatCard
          title="Active orders"
          value={result ? stats.activeOrders : "—"}
          icon={Activity}
          description="Orders not yet completed"
          tone="amber"
        />

        <DashboardStatCard
          title="Completed orders"
          value={result ? stats.completedOrders : "—"}
          icon={CheckCircle2}
          description="Completed, non-archived orders"
          tone="green"
        />
      </div>

      <AdminOrderFilters
        filters={filters}
        onChange={updateFilter}
        onReset={resetFilters}
      />

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50
            p-4 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {loading ? (
        <Loader message="Loading orders..." />
      ) : !error ? (
        <AdminOrderTable
          orders={result?.orders || []}
          page={page}
          limit={limit}
          total={Number(result?.total || 0)}
          onPageChange={setPage}
          loading={loading}
        />
      ) : null}
    </div>
  );
}