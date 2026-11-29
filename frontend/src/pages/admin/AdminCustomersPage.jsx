import {
  Users,
  UserPlus,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import SalesDirectory from
  "../../components/admin/sales/SalesDirectory";

import {
  SalesDate,
} from "../../components/admin/sales/SalesDetails";

import {
  getAdminCustomers,
} from "../../services/adminSales.service";

import {
  formatCurrency,
} from "../../utils/currency";

const stats = [
  {
    key: "totalCustomers",
    label: "Total customers",
    icon: Users,
  },
  {
    key: "payingCustomers",
    label: "Customers with paid orders",
    icon: ShoppingBag,
  },
  {
    key: "newCustomers",
    label: "New this month",
    icon: UserPlus,
  },
];

const filters = [
  {
    value: "paying",
    label: "Paying customers",
  },
  {
    value: "new",
    label: "New this month",
  },
];

const columns = [
  {
    key: "full_name",
    label: "Customer",
    render: (record) => (
      <div className="flex items-center gap-3">

        <div className="flex h-10 w-10
          shrink-0 items-center justify-center
          rounded-full bg-primary-light
          font-semibold text-primary">

          {(record.full_name || "Customer")
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((name) => name[0])
            .join("")
            .toUpperCase()}
        </div>

        <div>
          <p className="font-semibold text-primary">
            {record.full_name || "Unnamed customer"}
          </p>

          <p className="text-xs text-muted">
            {record.email || "—"}
          </p>
        </div>
      </div>
    ),
  },
  {
    key: "company_name",
    label: "Company",
  },
  {
    key: "total_orders",
    label: "Orders",
  },
  {
    key: "total_quotes",
    label: "Quotes",
  },
  {
    key: "total_spent",
    label: "Paid order value",
    render: (record) =>
      formatCurrency(record.total_spent),
  },
  {
    key: "created_at",
    label: "Joined",
    render: (record) => (
      <SalesDate value={record.created_at} />
    ),
  },
  {
    key: "action",
    label: "Action",
    render: (record) => (
      <Link
        to={`/admin/customers/${record.id}`}
        className="inline-flex items-center
          gap-1 font-medium text-accent"
      >
        View
        <ArrowRight size={15} />
      </Link>
    ),
  },
];

export default function AdminCustomersPage() {
  return (
    <SalesDirectory
      title="Customer management"
      description="Manage customer information and purchase history."
      fetchRecords={getAdminCustomers}
      columns={columns}
      filters={filters}
      stats={stats}
    />
  );
}