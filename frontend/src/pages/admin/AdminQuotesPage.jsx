import {
  FileText,
  Clock,
  CheckCircle,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import SalesDirectory from
  "../../components/admin/sales/SalesDirectory";

import {
  SalesDate,
  SalesStatus,
} from "../../components/admin/sales/SalesDetails";

import {
  getAdminQuotes,
} from "../../services/adminSales.service";

import {
  formatCurrency,
} from "../../utils/currency";

const stats = [
  {
    key: "totalQuotes",
    label: "Total quotations",
    icon: FileText,
  },
  {
    key: "openQuotes",
    label: "Open quotations",
    icon: Clock,
  },
  {
    key: "convertedQuotes",
    label: "Converted to orders",
    icon: CheckCircle,
  },
];

const filters = [
  { value: "draft", label: "Draft" },
  { value: "issued", label: "Issued" },
  { value: "accepted", label: "Accepted" },
  { value: "expired", label: "Expired" },
  { value: "converted", label: "Converted" },
  { value: "cancelled", label: "Cancelled" },
];

const columns = [
  {
    key: "quote_number",
    label: "Quotation",
    render: (record) => (
      <Link
        to={`/admin/quotes/${record.id}`}
        className="font-semibold text-primary
          hover:text-accent"
      >
        {record.quote_number}
      </Link>
    ),
  },
  {
    key: "customer_name",
    label: "Customer",
    render: (record) => (
      <div>
        <p className="font-medium">
          {record.customer_name || "—"}
        </p>

        <p className="text-xs text-muted">
          {record.company_name}
        </p>
      </div>
    ),
  },
  {
    key: "created_at",
    label: "Created",
    render: (record) => (
      <SalesDate value={record.created_at} />
    ),
  },
  {
    key: "valid_until",
    label: "Valid until",
    render: (record) => (
      <SalesDate value={record.valid_until} />
    ),
  },
  {
    key: "total_amount",
    label: "Total incl. VAT",
    render: (record) =>
      formatCurrency(
        record.total_amount,
        record.currency
      ),
  },
  {
    key: "display_status",
    label: "Status",
    render: (record) => (
      <SalesStatus
        status={record.display_status}
      />
    ),
  },
  {
    key: "order_number",
    label: "Order",
    render: (record) =>
      record.order_id ? (
        <Link
          to={`/admin/orders/${record.order_id}`}
          className="font-medium text-accent"
        >
          {record.order_number}
        </Link>
      ) : "—",
  },
  {
    key: "action",
    label: "Action",
    render: (record) => (
      <Link
        to={`/admin/quotes/${record.id}`}
        className="inline-flex items-center
          gap-1 text-accent"
      >
        View
        <ArrowRight size={15} />
      </Link>
    ),
  },
];

export default function AdminQuotesPage() {
  return (
    <SalesDirectory
      title="Quotation management"
      description="Review customer quotations and track order conversions."
      fetchRecords={getAdminQuotes}
      columns={columns}
      filters={filters}
      stats={stats}
    />
  );
}