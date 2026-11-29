import { useState } from "react";

import {
  Layers,
  Package,
  Ruler,
  SlidersHorizontal,
  ListChecks,
  Plus,
  RefreshCw,
  ArrowLeft,
  Info,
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

import useAdminCatalogue from
  "../../hooks/useAdminCatalogue";

import {
  materialFields,
  materialDefaults,
  getProductMaterialFields,
  productMaterialDefaults,
  dimensionFields,
  dimensionDefaults,
  optionFields,
  optionDefaults,
  optionValueFields,
  optionValueDefaults,
} from "../../constants/configurationFields";

const tabs = [
  {
    key: "materials",
    label: "Material library",
    icon: Layers,
  },
  {
    key: "product_materials",
    label: "Assigned materials",
    icon: Package,
  },
  {
    key: "product_dimensions",
    label: "Dimensions",
    icon: Ruler,
  },
  {
    key: "product_options",
    label: "Product options",
    icon: SlidersHorizontal,
  },
  {
    key: "product_option_values",
    label: "Option values",
    icon: ListChecks,
  },
];

const resourceLabels = {
  materials: "material",
  product_materials: "material assignment",
  product_dimensions: "dimension configuration",
  product_options: "product option",
  product_option_values: "option value",
};

const inputClass =
  "w-full rounded-lg border border-line " +
  "bg-white px-3 py-2.5 text-sm " +
  "outline-none focus:border-accent";

function price(value) {
  return Number(value || 0).toLocaleString(
    "en-GB",
    {
      style: "currency",
      currency: "GBP",
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }
  );
}

const statusColumn = {
  key: "is_active",
  label: "Status",
  render: (record) => (
    <CatalogueStatus active={record.is_active} />
  ),
};

const defaultColumn = {
  key: "is_default",
  label: "Default",
  render: (record) =>
    record.is_default ? "Yes" : "No",
};

export default function AdminProductConfigurationPage() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const products = useAdminCatalogue("products");

  const materials = useAdminCatalogue("materials");

  const assignments =
    useAdminCatalogue("product_materials");

  const dimensions =
    useAdminCatalogue("product_dimensions");

  const options =
    useAdminCatalogue("product_options");

  const optionValues =
    useAdminCatalogue("product_option_values");

  const [tab, setTab] =
    useState("product_materials");

  const [selectedOptionId, setSelectedOptionId] =
    useState("");

  const [page, setPage] = useState(1);

  const [modal, setModal] = useState(null);

  const [notice, setNotice] = useState("");

  const [formError, setFormError] = useState("");

  const resourceHooks = {
    materials,
    product_materials: assignments,
    product_dimensions: dimensions,
    product_options: options,
    product_option_values: optionValues,
  };

  const allHooks = [
    products,
    materials,
    assignments,
    dimensions,
    options,
    optionValues,
  ];

  const loading = allHooks.some(
    (hook) => hook.loading
  );

  const error = allHooks.find(
    (hook) => hook.error
  )?.error;

  const requestedProductId =
    searchParams.get("productId");

  const productId =
    products.records.some(
      (record) => record.id === requestedProductId
    )
      ? requestedProductId
      : products.records[0]?.id || "";

  const selectedProduct = products.records.find(
    (record) => record.id === productId
  );

  const productMaterials =
    assignments.records.filter(
      (record) => record.product_id === productId
    );

  const productDimensions =
    dimensions.records.filter(
      (record) => record.product_id === productId
    );

  const productOptions =
    options.records.filter(
      (record) => record.product_id === productId
    );

  const optionId = productOptions.some(
    (record) => record.id === selectedOptionId
  )
    ? selectedOptionId
    : productOptions[0]?.id || "";

  const currentOption = productOptions.find(
    (record) => record.id === optionId
  );

  const currentValues =
    optionValues.records.filter(
      (record) => record.option_id === optionId
    );

  const materialMap = Object.fromEntries(
    materials.records.map((record) => [
      record.id,
      record.name,
    ])
  );

  const recordsByTab = {
    materials: materials.records,
    product_materials: productMaterials,
    product_dimensions: productDimensions,
    product_options: productOptions,
    product_option_values: currentValues,
  };

  const records = recordsByTab[tab];

  function refresh() {
    allHooks.forEach((hook) => hook.reload());
  }

  function changeProduct(id) {
    setSearchParams({
      productId: id,
    });

    setSelectedOptionId("");
    setPage(1);
    setNotice("");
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
      optionId,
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
      [
        "product_materials",
        "product_dimensions",
        "product_options",
      ].includes(modal.resource)
    ) {
      payload.product_id = modal.productId;
    }

    if (
      modal.resource === "product_option_values"
    ) {
      payload.option_id = modal.optionId;
    }

    if (
      modal.resource === "product_dimensions"
    ) {
      if (
        payload.min_width_mm >
          payload.max_width_mm ||
        payload.min_height_mm >
          payload.max_height_mm
      ) {
        setFormError(
          "Minimum dimensions cannot exceed maximum dimensions."
        );

        return;
      }

      if (
        payload.default_width_mm <
          payload.min_width_mm ||
        payload.default_width_mm >
          payload.max_width_mm ||
        payload.default_height_mm <
          payload.min_height_mm ||
        payload.default_height_mm >
          payload.max_height_mm
      ) {
        setFormError(
          "Default dimensions must be within the allowed range."
        );

        return;
      }
    }

    if (
      payload.is_default &&
      !payload.is_active
    ) {
      setFormError(
        "A default selection must be active."
      );

      return;
    }

    if (
      modal.resource === "product_materials" &&
      payload.is_default
    ) {
      const existingDefault =
        assignments.records.find(
          (record) =>
            record.product_id === modal.productId &&
            record.id !== modal.record?.id &&
            record.is_active &&
            record.is_default
        );

      if (existingDefault) {
        setFormError(
          "Remove the existing default material before selecting another default."
        );

        return;
      }
    }

    if (
      modal.resource === "product_option_values" &&
      payload.is_default
    ) {
      const existingDefault =
        optionValues.records.find(
          (record) =>
            record.option_id === modal.optionId &&
            record.id !== modal.record?.id &&
            record.is_active &&
            record.is_default
        );

      if (existingDefault) {
        setFormError(
          "Remove the existing default option value first."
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
        "Configuration saved successfully."
      );

      setModal(null);
      setPage(1);
    }
  }

  function getFormConfiguration() {
    switch (modal?.resource) {
      case "materials":
        return {
          fields: materialFields,
          defaults: materialDefaults,
        };

      case "product_materials":
        return {
          fields: getProductMaterialFields(
            materials.records.filter(
              (record) =>
                record.is_active ||
                record.id ===
                  modal.record?.material_id
            )
          ),
          defaults: productMaterialDefaults,
        };

      case "product_dimensions":
        return {
          fields: dimensionFields,
          defaults: dimensionDefaults,
        };

      case "product_options":
        return {
          fields: optionFields,
          defaults: optionDefaults,
        };

      case "product_option_values":
        return {
          fields: optionValueFields,
          defaults: optionValueDefaults,
        };

      default:
        return {
          fields: [],
          defaults: {},
        };
    }
  }

  const columnsByTab = {
    materials: [
      {
        key: "name",
        label: "Material name",
      },
      {
        key: "code",
        label: "Code",
      },
      {
        key: "thickness_mm",
        label: "Thickness",
        render: (record) =>
          record.thickness_mm == null
            ? "—"
            : `${record.thickness_mm} mm`,
      },
      statusColumn,
    ],

    product_materials: [
      {
        key: "material_id",
        label: "Material",
        render: (record) =>
          materialMap[record.material_id] || "—",
      },
      {
        key: "price_multiplier",
        label: "Multiplier",
        render: (record) =>
          `${record.price_multiplier}×`,
      },
      {
        key: "additional_unit_price",
        label: "Additional price",
        render: (record) =>
          price(record.additional_unit_price),
      },
      defaultColumn,
      statusColumn,
    ],

    product_dimensions: [
      {
        key: "width",
        label: "Width range",
        render: (record) =>
          `${record.min_width_mm}–${record.max_width_mm} mm`,
      },
      {
        key: "height",
        label: "Height range",
        render: (record) =>
          `${record.min_height_mm}–${record.max_height_mm} mm`,
      },
      {
        key: "default_size",
        label: "Default size",
        render: (record) =>
          `${record.default_width_mm} × ${record.default_height_mm} mm`,
      },
      {
        key: "allow_custom_dimensions",
        label: "Custom size",
        render: (record) =>
          record.allow_custom_dimensions
            ? "Allowed"
            : "Fixed",
      },
    ],

    product_options: [
      {
        key: "name",
        label: "Option",
      },
      {
        key: "option_key",
        label: "Key",
      },
      {
        key: "input_type",
        label: "Input type",
      },
      {
        key: "is_required",
        label: "Required",
        render: (record) =>
          record.is_required ? "Yes" : "No",
      },
      {
        key: "sort_order",
        label: "Display order",
      },
      statusColumn,
    ],

    product_option_values: [
      {
        key: "label",
        label: "Label",
      },
      {
        key: "value",
        label: "Value",
      },
      {
        key: "additional_unit_price",
        label: "Additional price",
        render: (record) =>
          price(record.additional_unit_price),
      },
      {
        key: "price_multiplier",
        label: "Multiplier",
        render: (record) =>
          `${record.price_multiplier}×`,
      },
      defaultColumn,
      statusColumn,
    ],
  };

  const canAdd =
    !loading &&
    !error &&
    (
      tab === "materials" ||
      Boolean(productId)
    ) &&
    (
      tab !== "product_dimensions" ||
      productDimensions.length === 0
    ) &&
    (
      tab !== "product_materials" ||
      materials.records.some(
        (record) => record.is_active
      )
    ) &&
    (
      tab !== "product_option_values" ||
      Boolean(optionId)
    );

  const formConfiguration =
    getFormConfiguration();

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

      <div className="flex flex-wrap
        items-start justify-between gap-4">

        <div>
          <h1 className="text-3xl
            font-bold text-primary">
            Product configuration
          </h1>

          <p className="mt-2 text-sm text-muted">
            Manage materials, dimensions and
            product-specific customisation.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={loading}
          onClick={refresh}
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
        <div
          role="status"
          className="rounded-lg bg-accent-light
            p-4 text-sm text-accent"
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50
            p-4 text-sm text-danger"
        >
          {error}
        </div>
      )}

      <section className="rounded-xl border
        border-line bg-white p-5">

        <label
          htmlFor="configuration-product"
          className="mb-2 block text-sm
            font-medium text-primary"
        >
          Select product
        </label>

        <select
          id="configuration-product"
          value={productId}
          disabled={loading}
          onChange={(event) =>
            changeProduct(event.target.value)
          }
          className={inputClass}
        >
          <option value="">
            Select a product
          </option>

          {products.records.map((product) => (
            <option
              key={product.id}
              value={product.id}
            >
              {product.name} — {product.product_code}
            </option>
          ))}
        </select>

        {selectedProduct && (
          <div className="mt-4 flex
            flex-wrap items-center gap-3">

            <span className="text-sm text-muted">
              {selectedProduct.product_code}
            </span>

            <CatalogueStatus
              active={selectedProduct.is_active}
            />
          </div>
        )}
      </section>

      <div className="grid grid-cols-2
        gap-4 lg:grid-cols-4">

        {[
          {
            label: "Material assignments",
            value: productMaterials.length,
            icon: Layers,
          },
          {
            label: "Dimensions",
            value: productDimensions.length
              ? "Configured"
              : "Pending",
            icon: Ruler,
          },
          {
            label: "Product options",
            value: productOptions.length,
            icon: SlidersHorizontal,
          },
          {
            label: "Active options",
            value: productOptions.filter(
              (record) => record.is_active
            ).length,
            icon: ListChecks,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border
                border-line bg-white p-4"
            >
              <Icon
                size={20}
                className="mb-3 text-accent"
              />

              <p className="text-xs text-muted">
                {item.label}
              </p>

              <p className="mt-1 text-xl
                font-semibold text-primary">
                {item.value}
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
                  gap-2 rounded-lg px-3 py-2.5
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

        {tab === "product_option_values" && (
          <div className="mt-5">

            <label
              htmlFor="configuration-option"
              className="mb-2 block text-sm
                font-medium text-primary"
            >
              Select product option
            </label>

            <select
              id="configuration-option"
              value={optionId}
              onChange={(event) => {
                setSelectedOptionId(
                  event.target.value
                );

                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">
                Select an option
              </option>

              {productOptions.map((option) => (
                <option
                  key={option.id}
                  value={option.id}
                >
                  {option.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-5 flex flex-wrap
          items-center justify-between gap-3">

          <div>
            <h2 className="font-semibold
              text-primary">

              {
                tabs.find(
                  (item) => item.key === tab
                )?.label
              }
            </h2>

            <p className="mt-1 text-xs text-muted">
              {records.length} records

              {tab === "product_option_values" &&
                currentOption &&
                ` · ${currentOption.name}`}
            </p>
          </div>

          <Button
            disabled={!canAdd}
            onClick={() => openModal()}
          >
            <Plus size={17} />

            {tab === "product_dimensions"
              ? "Configure dimensions"
              : `Add ${resourceLabels[tab]}`}
          </Button>
        </div>
      </section>

      {loading ? (
        <Loader
          message="Loading product configuration..."
        />
      ) : !error ? (
        <CatalogueTable
          columns={columnsByTab[tab]}
          records={records}
          onEdit={openModal}
          page={page}
          pageSize={10}
          onPageChange={setPage}
        />
      ) : null}

      <div className="flex items-start gap-3
        rounded-xl border border-line
        bg-white p-4">

        <Info
          size={20}
          className="shrink-0 text-accent"
        />

        <div>
          <h3 className="font-medium text-primary">
            Configuration guidelines
          </h3>

          <p className="mt-1 text-sm
            leading-relaxed text-muted">
            Configure at least one active material,
            valid dimensions and the required option
            values before activating a product.
            Pricing rules will be configured separately.
            To change a default selection, remove the
            existing default first.
          </p>
        </div>
      </div>

      {modal && (
        <CatalogueModal
          title={`${
            modal.record ? "Edit" : "Add"
          } ${resourceLabels[modal.resource]}`}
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