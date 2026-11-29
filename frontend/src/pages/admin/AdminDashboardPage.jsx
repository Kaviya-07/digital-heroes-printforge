import { useEffect, useState } from "react";

import {
  Wallet,
  ShoppingBag,
  Users,
  TrendingUp,
  FileCheck,
  Factory,
  CheckCircle2,
  CreditCard,
  RefreshCw,
  AlertCircle,
  CalendarDays,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import DashboardStatCard from
  "../../components/admin/dashboard/DashboardStatCard";

import RevenueChart from
  "../../components/admin/dashboard/RevenueChart";

import OrderPipelineChart from
  "../../components/admin/dashboard/OrderPipelineChart";

import TopProducts from
  "../../components/admin/dashboard/TopProducts";

import RecentOrders from
  "../../components/admin/dashboard/RecentOrders";

import QuickActions from
  "../../components/admin/dashboard/QuickActions";

import {
  getAdminDashboard,
} from "../../services/admin.service";

import {
  formatCurrency,
} from "../../utils/currency";

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-GB");
}

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const result = await getAdminDashboard();

        if (!result?.stats) {
          throw new Error(
            "Invalid dashboard response."
          );
        }

        if (active) {
          setDashboard(result);
        }
      } catch (error) {
        if (active) {
          setError(
            error.response?.data?.message ||
            error.message ||
            "Unable to load dashboard."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [revision]);

  function refreshDashboard() {
    setRevision((value) => value + 1);
  }

  const stats = dashboard?.stats || {};

  const cards = [
    {
      title: "Paid order value",
      value: formatCurrency(stats.totalRevenue),
      icon: Wallet,
      description: "Fully paid orders · VAT inclusive",
      tone: "green",
    },
    {
      title: "Total orders",
      value: formatNumber(stats.totalOrders),
      icon: ShoppingBag,
      description: "All recorded orders",
      tone: "blue",
    },
    {
      title: "Total customers",
      value: formatNumber(stats.totalCustomers),
      icon: Users,
      description: "Registered customer accounts",
      tone: "purple",
    },
    {
      title: "Average order value",
      value: formatCurrency(stats.averageOrderValue),
      icon: TrendingUp,
      description: "Average fully paid order",
      tone: "green",
    },
    {
      title: "Pending proofs",
      value: formatNumber(stats.pendingProofs),
      icon: FileCheck,
      description: "Latest proofs awaiting review",
      tone: "amber",
    },
    {
      title: "In production",
      value: formatNumber(stats.inProduction),
      icon: Factory,
      description: "Orders in production stage",
      tone: "blue",
    },
    {
      title: "Completed orders",
      value: formatNumber(stats.completedOrders),
      icon: CheckCircle2,
      description: "Successfully completed orders",
      tone: "green",
    },
    {
      title: "Pending payments",
      value: formatNumber(stats.pendingPayments),
      icon: CreditCard,
      description: "Orders awaiting payment confirmation",
      tone: "amber",
    },
  ];

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap
        items-start justify-between gap-4">

        <div>
          <p className="text-sm font-medium text-accent">
            Administration
          </p>

          <h1 className="mt-1 text-3xl
            font-bold tracking-tight
            text-primary">

            Dashboard
          </h1>

          <p className="mt-2 text-sm text-muted">
            Monitor sales, orders, customers
            and production activities.
          </p>
        </div>

        <div className="flex flex-wrap
          items-center gap-3">

          <div className="flex items-center
            gap-2 rounded-lg border
            border-line bg-white px-3 py-2.5
            text-xs text-muted">

            <CalendarDays size={16} />

            {new Date().toLocaleDateString(
              "en-GB",
              {
                day: "numeric",
                month: "long",
                year: "numeric",
              }
            )}
          </div>

          <Button
            variant="outline"
            disabled={loading}
            onClick={refreshDashboard}
          >
            <RefreshCw
              size={16}
              className={
                loading ? "animate-spin" : ""
              }
            />

            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center
            gap-3 rounded-xl border
            border-red-200 bg-red-50 p-4"
        >
          <AlertCircle
            size={22}
            className="text-danger"
          />

          <p className="flex-1 text-sm text-danger">
            {error}
          </p>

          <Button
            variant="outline"
            size="sm"
            onClick={refreshDashboard}
          >
            Try again
          </Button>
        </div>
      )}

      {loading && !dashboard ? (
        <Loader message="Loading dashboard analytics..." />
      ) : dashboard ? (
        <>
          <div className="grid grid-cols-1
            gap-4 sm:grid-cols-2
            xl:grid-cols-4">

            {cards.map((card) => (
              <DashboardStatCard
                key={card.title}
                {...card}
              />
            ))}
          </div>

          <div className="grid grid-cols-1
            gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">

            <RevenueChart
              data={dashboard.monthlySales || []}
            />

            <OrderPipelineChart
              data={dashboard.pipeline || []}
            />
          </div>

          <div className="grid grid-cols-1
            gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">

            <TopProducts
              products={dashboard.topProducts || []}
            />

            <QuickActions />
          </div>

          <RecentOrders
            orders={dashboard.recentOrders || []}
          />

          {dashboard.generatedAt && (
            <p className="text-right text-xs text-muted">
              Last updated:{" "}
              {new Date(
                dashboard.generatedAt
              ).toLocaleString("en-GB")}
            </p>
          )}
        </>
      ) : null}
    </div>
  );
}