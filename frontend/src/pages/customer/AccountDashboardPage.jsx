import {
  Link,
} from "react-router-dom";

import {
  Package,
  Clock3,
  Palette,
  FileCheck,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

import Loader from "../../components/common/Loader";
import OrderTable from "../../components/account/OrderTable";

import useAccountData from "../../hooks/useAccountData";

import {
  getOrders,
} from "../../services/checkout.service";

import {
  getProfile,
  getSavedDesigns,
  extractList,
} from "../../services/account.service";

async function fetchDashboard() {
  const [profileResult, ordersResult, designsResult] =
    await Promise.all([
      getProfile(),
      getOrders({ page: 1, limit: 100 }),
      getSavedDesigns({ page: 1, limit: 100 }),
    ]);

  return {
    profile:
      profileResult.profile || profileResult,

    orders: extractList(
      ordersResult,
      "orders"
    ),

    designs: extractList(
      designsResult,
      "designs"
    ),

    orderTotal:
      ordersResult.pagination?.total ??
      ordersResult.total,

    designTotal:
      designsResult.pagination?.total ??
      designsResult.total,
  };
}

export default function AccountDashboardPage() {
  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(fetchDashboard);

  if (loading) {
    return <Loader message="Loading dashboard..." />;
  }

  if (error) {
    return (
      <div className="rounded-xl border
        border-line bg-white p-6">

        <AlertCircle className="text-danger" />

        <p className="mt-3 text-danger">
          {error}
        </p>

        <button
          onClick={reload}
          className="mt-4 text-accent underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const profile = data?.profile || {};
  const orders = data?.orders || [];
  const designs = data?.designs || [];

  const activeOrders = orders.filter(
    (order) =>
      !["completed", "cancelled"].includes(
        order.status
      )
  );

  const proofOrders = orders.filter(
    (order) => order.status === "proof"
  );

  const stats = [
    {
      label: "Total orders",
      value: data?.orderTotal ?? orders.length,
      icon: Package,
      path: "/account/orders",
    },
    {
      label: "Active orders",
      value: activeOrders.length,
      icon: Clock3,
      path: "/account/orders",
    },
    {
      label: "Saved designs",
      value: data?.designTotal ?? designs.length,
      icon: Palette,
      path: "/account/designs",
    },
    {
      label: "Orders at proof stage",
      value: proofOrders.length,
      icon: FileCheck,
      path: "/account/orders?status=proof",
    },
  ];

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-primary">
          My dashboard
        </h1>

        <p className="mt-2 text-muted">
          Welcome back
          {profile.full_name
            ? `, ${profile.full_name}`
            : ""}
          ! Manage your printing projects.
        </p>
      </div>

      <div className="grid grid-cols-2
        gap-4 xl:grid-cols-4">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <Link
              key={stat.label}
              to={stat.path}
              className="rounded-xl border
                border-line bg-white p-5
                transition hover:border-accent"
            >
              <div className="flex h-10 w-10
                items-center justify-center
                rounded-lg bg-primary-light">

                <Icon
                  size={20}
                  className="text-accent"
                />
              </div>

              <p className="mt-4 text-sm text-muted">
                {stat.label}
              </p>

              <p className="mt-1 text-3xl
                font-bold text-primary">

                {stat.value}
              </p>
            </Link>
          );
        })}
      </div>

      {orders.length >= 100 && (
        <p className="text-xs text-muted">
          Active and proof-stage counts reflect
          the first 100 retrieved orders.
        </p>
      )}

      <section>
        <div className="mb-4 flex
          items-center justify-between">

          <h2 className="text-lg font-semibold text-primary">
            Recent orders
          </h2>

          <Link
            to="/account/orders"
            className="flex items-center gap-1
              text-sm font-medium text-accent"
          >
            View all
            <ArrowRight size={16} />
          </Link>
        </div>

        <OrderTable orders={orders.slice(0, 5)} />
      </section>

      <section className="flex flex-wrap
        items-center justify-between gap-4
        rounded-xl bg-primary p-6 text-white">

        <div>
          <h2 className="text-xl font-semibold">
            Start your next printing project
          </h2>

          <p className="mt-2 text-sm text-white/75">
            Explore our products and create
            personalised artwork.
          </p>
        </div>

        <Link
          to="/products"
          className="flex items-center gap-2
            rounded-lg bg-white px-5 py-3
            font-medium text-primary"
        >
          Browse products
          <ArrowRight size={18} />
        </Link>
      </section>
    </div>
  );
}