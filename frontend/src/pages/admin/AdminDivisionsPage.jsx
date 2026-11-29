import { useState } from "react";

import {
  Layers,
  FolderTree,
  CheckCircle2,
  Plus,
  Search,
  RefreshCw,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import DashboardStatCard from
  "../../components/admin/dashboard/DashboardStatCard";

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
  divisionFields,
  divisionDefaults,
  getCategoryFields,
  categoryDefaults,
} from "../../constants/catalogueFields";

export default function AdminDivisionsPage() {
  const divisions = useAdminCatalogue("divisions");

  const categories = useAdminCatalogue("categories");

  const [tab, setTab] = useState("divisions");

  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);

  const [modal, setModal] = useState(null);

  const [notice, setNotice] = useState("");

  const activeResource =
    tab === "divisions" ? divisions : categories;

  const loading =
    divisions.loading || categories.loading;

  const error =
    divisions.error || categories.error;

  const divisionMap = Object.fromEntries(
    divisions.records.map((division) => [
      division.id,
      division.name,
    ])
  );

  const filteredRecords =
    activeResource.records.filter((record) => {
      const query = search.trim().toLowerCase();

      return [
        record.name,
        record.slug,
        divisionMap[record.division_id],
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query)
      );
    });

  function changeTab(value) {
    setTab(value);
    setSearch("");
    setPage(1);
    setNotice("");
  }

  function openModal(record = null) {
    activeResource.clearSaveError();
    setNotice("");

    setModal({
      resource: tab,
      record,
    });
  }

  const modalResource =
    modal?.resource === "categories"
      ? categories
      : divisions;

  const isDivision =
    modal?.resource === "divisions";

  function closeModal() {
    if (!modalResource.saving) {
      setModal(null);
    }
  }

  async function saveRecord(payload) {
    const result = await modalResource.save(
      payload,
      modal.record?.id
    );

    if (result) {
      setNotice(
        `${isDivision ? "Division" : "Category"} ${
          modal.record ? "updated" : "created"
        } successfully.`
      );

      setModal(null);
      setPage(1);
    }
  }

  const columns = [
    {
      key: "name",
      label: tab === "divisions"
        ? "Division"
        : "Category",

      render: (record) => (
        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10
            shrink-0 items-center justify-center
            rounded-lg bg-primary-light text-primary">

            {tab === "divisions" ? (
              <Layers size={20} />
            ) : (
              <FolderTree size={20} />
            )}
          </div>

          <div>
            <p className="font-semibold text-primary">
              {record.name}
            </p>

            <p className="mt-1 text-xs text-muted">
              {record.slug}
            </p>
          </div>
        </div>
      ),
    },

    ...(tab === "categories"
      ? [{
          key: "division_id",
          label: "Division",
          render: (record) =>
            divisionMap[record.division_id] || "—",
        }]
      : [{
          key: "category_count",
          label: "Categories",
          render: (record) =>
            categories.records.filter(
              (category) =>
                category.division_id === record.id
            ).length,
        }]),

    {
      key: "sort_order",
      label: "Display order",
    },
    {
      key: "is_active",
      label: "Status",
      render: (record) => (
        <CatalogueStatus active={record.is_active} />
      ),
    },
  ];

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-start
        justify-between gap-4">

        <div>
          <h1 className="text-3xl
            font-bold text-primary">

            Divisions & categories
          </h1>

          <p className="mt-2 text-sm text-muted">
            Organise and maintain the product catalogue.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={loading}
          onClick={() => {
            divisions.reload();
            categories.reload();
          }}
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

      <div className="grid grid-cols-1
        gap-4 sm:grid-cols-3">

        <DashboardStatCard
          title="Total divisions"
          value={divisions.records.length}
          icon={Layers}
          tone="blue"
          description="Product divisions"
        />

        <DashboardStatCard
          title="Total categories"
          value={categories.records.length}
          icon={FolderTree}
          tone="purple"
          description="Product categories"
        />

        <DashboardStatCard
          title="Active divisions"
          value={
            divisions.records.filter(
              (division) => division.is_active
            ).length
          }
          icon={CheckCircle2}
          tone="green"
          description="Enabled catalogue divisions"
        />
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

      <section className="rounded-xl
        border border-line bg-white p-4">

        <div className="flex flex-wrap
          items-center justify-between gap-3">

          <div className="flex gap-1
            rounded-lg bg-background p-1">

            {[
              ["divisions", "Divisions"],
              ["categories", "Categories"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={tab === value}
                onClick={() => changeTab(value)}
                className={`rounded-md px-4
                  py-2 text-sm font-medium ${
                    tab === value
                      ? "bg-primary text-white"
                      : "text-muted hover:text-primary"
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          <Button
            disabled={
              loading ||
              Boolean(error) ||
              (
                tab === "categories" &&
                divisions.records.length === 0
              )
            }
            onClick={() => openModal()}
          >
            <Plus size={17} />

            {tab === "divisions"
              ? "Add division"
              : "Add category"}
          </Button>
        </div>

        <div className="relative mt-4">

          <Search
            size={17}
            className="absolute left-3 top-3 text-muted"
          />

          <input
            type="search"
            aria-label={`Search ${tab}`}
            placeholder={`Search ${tab}...`}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg
              border border-line py-2.5
              pl-10 pr-3 text-sm outline-none
              focus:border-accent"
          />
        </div>
      </section>

      {loading ? (
        <Loader message={`Loading ${tab}...`} />
      ) : !error ? (
        <CatalogueTable
          columns={columns}
          records={filteredRecords}
          onEdit={openModal}
          page={page}
          pageSize={10}
          onPageChange={setPage}
        />
      ) : null}

      {modal && (
        <CatalogueModal
          title={`${
            modal.record ? "Edit" : "Add"
          } ${
            isDivision ? "division" : "category"
          }`}
          busy={modalResource.saving}
          onClose={closeModal}
        >
          <CatalogueForm
            fields={
              isDivision
                ? divisionFields
                : getCategoryFields(divisions.records)
            }
            defaults={
              isDivision
                ? divisionDefaults
                : categoryDefaults
            }
            record={modal.record}
            onSave={saveRecord}
            onCancel={closeModal}
            busy={modalResource.saving}
            error={modalResource.saveError}
          />
        </CatalogueModal>
      )}
    </div>
  );
}