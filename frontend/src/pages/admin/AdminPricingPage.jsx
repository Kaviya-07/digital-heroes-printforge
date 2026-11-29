import { useState } from "react";

import {
  Plus,
  RefreshCw,
  ArrowLeft,
  PoundSterling,
  Percent,
  Tags,
  Calculator,
} from "lucide-react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import CatalogueModal from
  "../../components/admin/catalogue/CatalogueModal";

import CatalogueForm from
  "../../components/admin/catalogue/CatalogueForm";

import CatalogueTable, {
  CatalogueStatus,
} from "../../components/admin/catalogue/CatalogueTable";

import AdminPricePreview from
  "../../components/admin/pricing/AdminPricePreview";

import useAdminCatalogue from
  "../../hooks/useAdminCatalogue";

import {
  taxRateFields,
  getTaxRateDefaults,
  getPricingRuleFields,
  getPricingRuleDefaults,
  volumeDiscountFields,
  volumeDiscountDefaults,
} from "../../constants/pricingFields";

import {
  formatCurrency,
} from "../../utils/currency";

const tabs = [
  {
    key: "pricing_rules",
    label: "Pricing rules",
    icon: PoundSterling,
  },
  {
    key: "tax_rates",
    label: "VAT rates",
    icon: Percent,
  },
  {
    key: "volume_discounts",
    label: "Volume discounts",
    icon: Tags,
  },
  {
    key: "preview",
    label: "Price calculator",
    icon: Calculator,
  },
];

const labels = {
  pricing_rules: "pricing rule",
  tax_rates: "VAT rate",
  volume_discounts: "discount tier",
};

const pricingTypes = {
  fixed: "Fixed",
  area: "Area based",
  perimeter: "Perimeter based",
};

const inputClass =
  "w-full rounded-lg border border-line " +
  "bg-white px-3 py-2.5 text-sm " +
  "outline-none focus:border-accent";

const statusColumn = {
  key: "is_active",
  label: "Status",
  render: (record) => (
    <CatalogueStatus active={record.is_active} />
  ),
};

export default function AdminPricingPage() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const products = useAdminCatalogue("products");

  const rules = useAdminCatalogue("pricing_rules");

  const taxes = useAdminCatalogue("tax_rates");

  const discounts =
    useAdminCatalogue("volume_discounts");

  const materials =
    useAdminCatalogue("materials");

  const assignments =
    useAdminCatalogue("product_materials");

  const dimensions =
    useAdminCatalogue("product_dimensions");

  const options =
    useAdminCatalogue("product_options");

  const optionValues =
    useAdminCatalogue("product_option_values");

  const [tab, setTab] =
    useState("pricing_rules");

  const [selectedRuleId, setSelectedRuleId] =
    useState("");

  const [modal, setModal] = useState(null);

  const [page, setPage] = useState(1);

  const [notice, setNotice] = useState("");

  const [formError, setFormError] = useState("");

  const [previewRevision, setPreviewRevision] =
    useState(0);

  const hooks = [
    products,
    rules,
    taxes,
    discounts,
    materials,
    assignments,
    dimensions,
    options,
    optionValues,
  ];

  const loading = hooks.some(
    (hook) => hook.loading
  );

  const error = hooks.find(
    (hook) => hook.error
  )?.error;

  const requestedId =
    searchParams.get("productId");

  const productId = products.records.some(
    (product) => product.id === requestedId
  )
    ? requestedId
    : products.records[0]?.id || "";

  const product = products.records.find(
    (record) => record.id === productId
  );

  const productRules = rules.records.filter(
    (rule) => rule.product_id === productId
  );

  const activeRule = productRules.find(
    (rule) => rule.is_active
  );

  const ruleId = productRules.some(
    (rule) => rule.id === selectedRuleId
  )
    ? selectedRuleId
    : activeRule?.id ||
      productRules[0]?.id ||
      "";

  const ruleDiscounts = discounts.records.filter(
    (discount) =>
      discount.pricing_rule_id === ruleId
  );

  const taxMap = Object.fromEntries(
    taxes.records.map((tax) => [
      tax.id,
      tax,
    ])
  );

  const materialMap = Object.fromEntries(
    materials.records.map((material) => [
      material.id,
      material,
    ])
  );

  const resourceHooks = {
    pricing_rules: rules,
    tax_rates: taxes,
    volume_discounts: discounts,
  };

  const recordsByTab = {
    pricing_rules: productRules,
    tax_rates: taxes.records,
    volume_discounts: ruleDiscounts,
  };

  function refresh() {
    hooks.forEach((hook) => hook.reload());

    setPreviewRevision(
      (previous) => previous + 1
    );
  }

  function changeTab(value) {
    setTab(value);
    setPage(1);
    setNotice("");
  }

  function openModal(record = null) {
    resourceHooks[tab].clearSaveError();

    setNotice("");
    setFormError("");

    setModal({
      resource: tab,
      record,
      productId,
      ruleId,
    });
  }

  const modalHook = modal
    ? resourceHooks[modal.resource]
    : null;

  function closeModal() {
    if (!modalHook?.saving) {
      setModal(null);
      setFormError("");
    }
  }

  async function saveRecord(values) {
    if (!modal) return;

    setFormError("");

    const payload = {
      ...values,
    };

    if (
      modal.resource === "pricing_rules"
    ) {
      payload.product_id = modal.productId;

      if (payload.pricing_type !== "area") {
        payload.price_per_square_cm = 0;
      }

      if (payload.pricing_type !== "perimeter") {
        payload.price_per_linear_cm = 0;
      }

      if (
        payload.is_active &&
        rules.records.some(
          (rule) =>
            rule.product_id === modal.productId &&
            rule.id !== modal.record?.id &&
            rule.is_active
        )
      ) {
        setFormError(
          "Deactivate the existing pricing rule before activating another."
        );

        return;
      }
    }

    if (
      modal.resource === "volume_discounts"
    ) {
      payload.pricing_rule_id = modal.ruleId;
    }

    if (
      modal.resource === "tax_rates" ||
      modal.resource === "pricing_rules"
    ) {
      payload.effective_to =
        payload.effective_to || null;

      if (
        payload.effective_to &&
        payload.effective_to <
          payload.effective_from
      ) {
        setFormError(
          "End date cannot precede start date."
        );

        return;
      }
    }

    const result = await modalHook.save(
      payload,
      modal.record?.id
    );

    if (result) {
      setNotice(
        "Pricing configuration saved successfully."
      );

      setModal(null);
      setPage(1);

      setPreviewRevision(
        (previous) => previous + 1
      );
    }
  }

  function getFormConfiguration() {
    switch (modal?.resource) {
      case "tax_rates":
        return {
          fields: taxRateFields,
          defaults: getTaxRateDefaults(),
        };

      case "pricing_rules":
        return {
          fields: getPricingRuleFields(
            taxes.records
          ),
          defaults: getPricingRuleDefaults(),
        };

      case "volume_discounts":
        return {
          fields: volumeDiscountFields,
          defaults: volumeDiscountDefaults,
        };

      default:
        return {
          fields: [],
          defaults: {},
        };
    }
  }

  const columns = {
    pricing_rules: [
      {
        key: "pricing_type",
        label: "Pricing type",
        render: (record) =>
          pricingTypes[record.pricing_type],
      },
      {
        key: "base_unit_price",
        label: "Base price",
        render: (record) =>
          formatCurrency(
            record.base_unit_price,
            record.currency,
            4
          ),
      },
      {
        key: "rate",
        label: "Additional rate",
        render: (record) =>
          record.pricing_type === "area"
            ? `${formatCurrency(
                record.price_per_square_cm,
                record.currency,
                4
              )}/cm²`
            : record.pricing_type === "perimeter"
              ? `${formatCurrency(
                  record.price_per_linear_cm,
                  record.currency,
                  4
                )}/cm`
              : "—",
      },
      {
        key: "setup_fee",
        label: "Setup fee",
        render: (record) =>
          formatCurrency(record.setup_fee),
      },
      {
        key: "minimum_order_price",
        label: "Minimum order",
        render: (record) =>
          formatCurrency(
            record.minimum_order_price
          ),
      },
      {
        key: "tax_rate_id",
        label: "VAT",
        render: (record) =>
          taxMap[record.tax_rate_id]
            ? `${taxMap[record.tax_rate_id].rate_percentage}%`
            : "—",
      },
      {
        key: "effective_from",
        label: "Effective from",
      },
      statusColumn,
    ],

    tax_rates: [
      {
        key: "name",
        label: "Tax name",
      },
      {
        key: "country_code",
        label: "Country",
      },
      {
        key: "rate_percentage",
        label: "VAT rate",
        render: (record) =>
          `${record.rate_percentage}%`,
      },
      {
        key: "effective_from",
        label: "Effective from",
      },
      {
        key: "effective_to",
        label: "Effective until",
      },
      statusColumn,
    ],

    volume_discounts: [
      {
        key: "minimum_quantity",
        label: "Minimum quantity",
      },
      {
        key: "discount_percentage",
        label: "Discount",
        render: (record) =>
          `${record.discount_percentage}%`,
      },
      statusColumn,
    ],
  };

  const canAdd =
    !loading &&
    !error &&
    (
      tab === "tax_rates" ||
      Boolean(productId)
    ) &&
    (
      tab !== "pricing_rules" ||
      taxes.records.length > 0
    ) &&
    (
      tab !== "volume_discounts" ||
      Boolean(ruleId)
    );

  const formConfiguration =
    getFormConfiguration();

  const previewMaterials =
    assignments.records.filter(
      (record) =>
        record.product_id === productId &&
        materialMap[record.material_id]?.is_active
    ).map((record) => ({
      ...record,
      materialName:
        materialMap[record.material_id]?.name,
    }));

  const stats = [
    {
      label: "Pricing rules",
      value: productRules.length,
      icon: PoundSterling,
    },
    {
      label: "Current VAT",
      value: activeRule &&
        taxMap[activeRule.tax_rate_id]
        ? `${taxMap[activeRule.tax_rate_id].rate_percentage}%`
        : "—",
      icon: Percent,
    },
    {
      label: "Active discount tiers",
      value: discounts.records.filter(
        (record) =>
          record.pricing_rule_id === activeRule?.id &&
          record.is_active
      ).length,
      icon: Tags,
    },
  ];

  return (
    <div className="space-y-6">

      <Link
        to="/admin/products"
        className="inline-flex items-center
          gap-2 text-sm font-medium text-accent"
      >
        <ArrowLeft size={16} />
        Back to products
      </Link>

      <div className="flex flex-wrap items-start
        justify-between gap-4">

        <div>
          <h1 className="text-3xl
            font-bold text-primary">
            Pricing management
          </h1>

          <p className="mt-2 text-sm text-muted">
            Configure prices, VAT and volume discounts.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={refresh}
          disabled={loading}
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

      <section className="rounded-xl border
        border-line bg-white p-5">

        <label
          htmlFor="pricing-product"
          className="mb-2 block text-sm
            font-medium text-primary"
        >
          Select product
        </label>

        <select
          id="pricing-product"
          value={productId}
          disabled={loading}
          onChange={(event) => {
            setSearchParams({
              productId: event.target.value,
            });

            setSelectedRuleId("");
            setPage(1);
            setNotice("");
          }}
          className={inputClass}
        >
          <option value="">
            Select product
          </option>

          {products.records.map((record) => (
            <option
              key={record.id}
              value={record.id}
            >
              {record.name} — {record.product_code}
            </option>
          ))}
        </select>

        {product && (
          <div className="mt-4">
            <Link
              to={`/admin/products/configuration?productId=${product.id}`}
              className="text-sm font-medium
                text-accent hover:underline"
            >
              Manage materials and dimensions
            </Link>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1
        gap-4 sm:grid-cols-3">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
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

              <p className="mt-2 text-3xl
                font-bold text-primary">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      <section className="rounded-xl border
        border-line bg-white p-4">

        <div className="flex flex-wrap gap-2">

          {tabs.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={tab === item.key}
                onClick={() =>
                  changeTab(item.key)
                }
                className={`inline-flex items-center
                  gap-2 rounded-lg px-4 py-2.5
                  text-sm font-medium ${
                    tab === item.key
                      ? "bg-primary text-white"
                      : "bg-background text-muted"
                  }`}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "volume_discounts" && (
          <div className="mt-5">

            <label
              htmlFor="discount-rule"
              className="mb-2 block text-sm"
            >
              Select pricing rule
            </label>

            <select
              id="discount-rule"
              value={ruleId}
              onChange={(event) => {
                setSelectedRuleId(
                  event.target.value
                );

                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">
                Select pricing rule
              </option>

              {productRules.map((rule) => (
                <option
                  key={rule.id}
                  value={rule.id}
                >
                  {pricingTypes[rule.pricing_type]}
                  {" — "}
                  {rule.effective_from}
                  {" — "}
                  {rule.is_active
                    ? "Active"
                    : "Inactive"}
                </option>
              ))}
            </select>
          </div>
        )}

        {tab !== "preview" && (
          <div className="mt-5 flex
            items-center justify-between gap-3">

            <p className="text-sm text-muted">
              {recordsByTab[tab].length} records
            </p>

            <Button
              disabled={!canAdd}
              onClick={() => openModal()}
            >
              <Plus size={17} />
              Add {labels[tab]}
            </Button>
          </div>
        )}
      </section>

      {loading ? (
        <Loader message="Loading pricing..." />
      ) : !error ? (
        tab === "preview" ? (
          product ? (
            <AdminPricePreview
              key={`${product.id}-${previewRevision}`}
              product={product}
              materials={previewMaterials}
              dimensions={
                dimensions.records.find(
                  (record) =>
                    record.product_id === productId
                )
              }
              options={
                options.records.filter(
                  (record) =>
                    record.product_id === productId
                )
              }
              optionValues={optionValues.records}
            />
          ) : (
            <p className="text-sm text-muted">
              Select a product to preview pricing.
            </p>
          )
        ) : (
          <CatalogueTable
            columns={columns[tab]}
            records={recordsByTab[tab]}
            onEdit={openModal}
            page={page}
            pageSize={10}
            onPageChange={setPage}
          />
        )
      ) : null}

      {modal && (
        <CatalogueModal
          title={`${
            modal.record ? "Edit" : "Add"
          } ${labels[modal.resource]}`}
          onClose={closeModal}
          busy={modalHook.saving}
        >
          <CatalogueForm
            fields={formConfiguration.fields}
            defaults={formConfiguration.defaults}
            record={modal.record}
            onSave={saveRecord}
            onCancel={closeModal}
            busy={modalHook.saving}
            error={
              formError ||
              modalHook.saveError
            }
          />
        </CatalogueModal>
      )}
    </div>
  );
}