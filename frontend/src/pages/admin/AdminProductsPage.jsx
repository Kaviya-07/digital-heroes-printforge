import { useState } from "react";

import {
  Package,
  PackageCheck,
  Star,
  Plus,
  Search,
  RefreshCw,
  Settings,
  PoundSterling,
} from "lucide-react";

import { Link } from "react-router-dom";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import CatalogueModal from
  "../../components/admin/catalogue/CatalogueModal";

import CatalogueForm from
  "../../components/admin/catalogue/CatalogueForm";

import CatalogueTable, {
  CatalogueStatus,
} from "../../components/admin/catalogue/CatalogueTable";

import useAdminCatalogue from
  "../../hooks/useAdminCatalogue";

import {
  getProductFields,
  productDefaults,
} from "../../constants/catalogueFields";

const inputClass =
  "w-full rounded-lg border border-line " +
  "bg-white px-3 py-2.5 text-sm " +
  "outline-none focus:border-accent";

export default function AdminProductsPage() {
  const products = useAdminCatalogue("products");

  const categories = useAdminCatalogue("categories");

  const [search, setSearch] = useState("");

  const [categoryId, setCategoryId] = useState("");

  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);

  const [modal, setModal] = useState(null);

  const [notice, setNotice] = useState("");

  const loading =
    products.loading || categories.loading;

  const error =
    products.error || categories.error;

  const categoryMap = Object.fromEntries(
    categories.records.map((category) => [
      category.id,
      category.name,
    ])
  );

  const filteredProducts =
    products.records.filter((product) => {
      const query = search.trim().toLowerCase();

      const matchesSearch = [
        product.name,
        product.product_code,
        product.slug,
        categoryMap[product.category_id],
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query)
      );

      return (
        matchesSearch &&
        (
          !categoryId ||
          product.category_id === categoryId
        ) &&
        (
          !status ||
          product.is_active ===
            (status === "active")
        )
      );
    });

  function openModal(record = null) {
    products.clearSaveError();
    setNotice("");
    setModal({ record });
  }

  function closeModal() {
    if (!products.saving) {
      setModal(null);
    }
  }

  async function saveProduct(payload) {
    if (!modal.record) {
      payload = {
        ...payload,
        is_active: false,
      };
    }

    const result = await products.save(
      payload,
      modal.record?.id
    );

    if (result) {
      setNotice(
        modal.record
          ? "Product updated successfully."
          : "Product created. Complete configuration and pricing before activation."
      );

      setModal(null);
      setPage(1);
    }
  }

  const columns = [
    {
      key: "name",
      label: "Product",
      render: (record) => (
        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10
            shrink-0 items-center justify-center
            rounded-lg bg-primary-light
            text-primary">

            <Package size={20} />
          </div>

          <div>
            <p className="font-semibold text-primary">
              {record.name}
            </p>

            <p className="text-xs text-muted">
              {record.product_code}
            </p>
          </div>
        </div>
      ),
    },

    {
      key: "category_id",
      label: "Category",
      render: (record) =>
        categoryMap[record.category_id] || "—",
    },

    {
      key: "quantity",
      label: "Quantity range",
      render: (record) =>
        `${record.minimum_quantity} – ${record.maximum_quantity}`,
    },

    {
      key: "production_days",
      label: "Production",
      render: (record) =>
        `${record.production_days} days`,
    },

    {
      key: "is_featured",
      label: "Featured",
      render: (record) =>
        record.is_featured ? "Yes" : "No",
    },

    {
      key: "is_active",
      label: "Status",
      render: (record) => (
        <CatalogueStatus
          active={record.is_active}
        />
      ),
    },

    {
      key: "configuration",
      label: "Configuration",
      render: (record) => (
        <div className="flex flex-col gap-2">

          <Link
            to={`/admin/products/configuration?productId=${record.id}`}
            className="inline-flex items-center
              gap-2 font-medium text-accent"
          >
            <Settings size={15} />
            Configure
          </Link>

          <Link
            to={`/admin/products/pricing?productId=${record.id}`}
            className="inline-flex items-center
              gap-2 font-medium text-accent"
          >
            <PoundSterling size={15} />
            Pricing
          </Link>
        </div>
      ),
    },
  ];

  const fields =
    getProductFields(categories.records)
      .filter((field) =>
        modal?.record ||
        field.name !== "is_active"
      );

  const stats = [
    {
      title: "Total products",
      value: products.records.length,
      icon: Package,
    },
    {
      title: "Active products",
      value: products.records.filter(
        (record) => record.is_active
      ).length,
      icon: PackageCheck,
    },
    {
      title: "Featured products",
      value: products.records.filter(
        (record) =>
          record.is_active &&
          record.is_featured
      ).length,
      icon: Star,
    },
  ];

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap
        items-start justify-between gap-4">

        <div>
          <h1 className="text-3xl
            font-bold text-primary">
            Product management
          </h1>

          <p className="mt-2 text-sm text-muted">
            Manage products, configuration and pricing.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">

          <Link
            to="/admin/products/pricing"
            className="inline-flex items-center
              gap-2 rounded-lg border border-line
              bg-white px-4 py-2.5 text-sm
              font-medium text-primary"
          >
            <PoundSterling size={16} />
            Pricing
          </Link>

          <Link
            to="/admin/products/configuration"
            className="inline-flex items-center
              gap-2 rounded-lg border border-line
              bg-white px-4 py-2.5 text-sm
              font-medium text-primary"
          >
            <Settings size={16} />
            Configuration
          </Link>

          <Button
            variant="outline"
            disabled={loading}
            onClick={() => {
              products.reload();
              categories.reload();
            }}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>

          <Button
            disabled={
              loading ||
              Boolean(error) ||
              categories.records.length === 0
            }
            onClick={() => openModal()}
          >
            <Plus size={18} />
            Add product
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1
        gap-4 sm:grid-cols-3">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-xl border
                border-line bg-white p-5"
            >
              <Icon
                size={22}
                className="mb-3 text-accent"
              />

              <p className="text-sm text-muted">
                {stat.title}
              </p>

              <p className="mt-2 text-3xl
                font-bold text-primary">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-accent-light
            p-4 text-sm text-accent"
        >
          {notice}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50
            p-4 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {!loading &&
        !error &&
        categories.records.length === 0 && (
          <div className="rounded-lg bg-amber-50
            p-4 text-sm text-amber-800">

            Create a category before adding products.

            <Link
              to="/admin/divisions"
              className="ml-2 underline"
            >
              Manage categories
            </Link>
          </div>
        )}

      <section className="grid grid-cols-1
        gap-3 rounded-xl border border-line
        bg-white p-4 md:grid-cols-3">

        <div className="relative">

          <Search
            size={17}
            className="absolute left-3 top-3
              text-muted"
          />

          <input
            type="search"
            aria-label="Search products"
            placeholder="Search products..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className={`${inputClass} pl-10`}
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(event) => {
            setCategoryId(event.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All categories</option>

          {categories.records.map((category) => (
            <option
              key={category.id}
              value={category.id}
            >
              {category.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </section>

      {loading ? (
        <Loader message="Loading products..." />
      ) : !error ? (
        <CatalogueTable
          columns={columns}
          records={filteredProducts}
          onEdit={openModal}
          page={page}
          pageSize={10}
          onPageChange={setPage}
        />
      ) : null}

      {modal && (
        <CatalogueModal
          title={
            modal.record
              ? "Edit product"
              : "Add product"
          }
          onClose={closeModal}
          busy={products.saving}
        >
          <CatalogueForm
            fields={fields}
            defaults={productDefaults}
            record={modal.record}
            onSave={saveProduct}
            onCancel={closeModal}
            busy={products.saving}
            error={products.saveError}
          />
        </CatalogueModal>
      )}
    </div>
  );
}