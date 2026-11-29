import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useParams,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  Layers,
  ArrowLeft,
  Save,
  Eye,
  ShoppingCart,
  X,
  UploadCloud,
  AlertCircle,
  CheckCircle2,
  LayoutTemplate,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";

import EditorToolbar from "../../components/editor/EditorToolbar";
import EditorSidebar from "../../components/editor/EditorSidebar";
import EditorCanvas from "../../components/editor/EditorCanvas";
import EditorProperties from "../../components/editor/EditorProperties";
import EditorPreview from "../../components/editor/EditorPreview";

import useArtworkCanvas from "../../hooks/useArtworkCanvas";
import useConfigurationStore from "../../stores/configurationStore";

import {
  getArtworkDimensions,
  getPrintDimensions,
} from "../../utils/artworkUtils";

import {
  normalizeProductDetails,
  buildPricingPayload,
} from "../../utils/productConfiguration";

import {
  getProducts,
  getProductDetails,
} from "../../services/product.service";

import {
  getTemplates,
  getTemplate,
  createDesign,
  createDesignVersion,
  uploadArtwork,
  addDesignToCart,
} from "../../services/design.service";

import {
  formatCurrency,
} from "../../utils/currency";

import useProductPricing from "../../hooks/useProductPricing";

function EditorModal({
  title,
  children,
  onClose,
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[100]
        flex items-center justify-center
        bg-black/50 p-4"
    >
      <div className="max-h-[85vh] w-full
        max-w-2xl overflow-auto
        rounded-2xl bg-white p-6">

        <div className="mb-5 flex
          items-center justify-between">

          <h2 className="text-xl
            font-bold text-primary">

            {title}
          </h2>

          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

function ArtworkWorkspace({
  product,
  configuration,
  initialMethod,
}) {
  const navigate = useNavigate();

  const dimensions = useMemo(
    () =>
      getArtworkDimensions(
        configuration,
        product.bleed_mm ?? 3,
        product.safe_margin_mm ?? 3
      ),
    [
      configuration,
      product.bleed_mm,
      product.safe_margin_mm,
    ]
  );

  const editor = useArtworkCanvas(dimensions);

  const {
    pricing,
    loading: pricingLoading,
  } = useProductPricing(
    product,
    configuration
  );

  const [designName, setDesignName] =
    useState(`${product.name} Design`);

  const [designId, setDesignId] =
    useState(null);

  const [designVersionId, setDesignVersionId] =
    useState(null);

  const [templateId, setTemplateId] =
    useState(null);

  const [designMethod, setDesignMethod] =
    useState("editor");

  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [uploading, setUploading] =
    useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [modal, setModal] = useState(
    initialMethod === "template"
      ? "templates"
      : initialMethod === "upload"
      ? "upload"
      : ""
  );

  const [templates, setTemplates] =
    useState([]);

  const [templatesLoading, setTemplatesLoading] =
    useState(false);

  const [uploadedArtwork, setUploadedArtwork] =
    useState(null);

  const [uploadFile, setUploadFile] =
    useState(null);

  const busy = saving || adding || uploading;

  useEffect(() => {
    if (modal !== "templates") return;

    let active = true;

    async function loadTemplates() {
      setTemplatesLoading(true);

      try {
        const result = await getTemplates(
          product.id
        );

        if (!active) return;

        setTemplates(
          Array.isArray(result)
            ? result
            : result.templates || []
        );
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load templates."
          );
        }
      } finally {
        if (active) {
          setTemplatesLoading(false);
        }
      }
    }

    loadTemplates();

    return () => {
      active = false;
    };
  }, [modal, product.id]);

  async function handleTemplate(id) {
    try {
      setError("");

      const result = await getTemplate(id);

      const template =
        result.template || result;

      if (
        Number(template.width_mm) !==
          Number(configuration.widthMm) ||
        Number(template.height_mm) !==
          Number(configuration.heightMm)
      ) {
        throw new Error(
          "This template does not match your selected dimensions."
        );
      }

      await editor.loadArtwork(
        template.editor_json
      );

      setTemplateId(id);
      setDesignMethod("template");
      setUploadedArtwork(null);

      setModal("");
      setMessage("Template applied.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message
      );
    }
  }

  async function handleArtworkUpload() {
    if (!uploadFile) {
      setError("Select an artwork file.");
      return;
    }

    if (uploadFile.size > 20 * 1024 * 1024) {
      setError(
        "Artwork must be below 20 MB."
      );
      return;
    }

    setUploading(true);
    setError("");

    try {
      const result = await uploadArtwork(
        uploadFile
      );

      const artwork =
        result.artwork ||
        result.upload ||
        result;

      if (!artwork.id) {
        throw new Error(
          "Artwork upload ID was not returned."
        );
      }

      if (
        artwork.validation_status === "invalid"
      ) {
        throw new Error(
          artwork.validation_message ||
          "Artwork validation failed."
        );
      }

      setUploadedArtwork(artwork);
      setDesignMethod("upload");
      setTemplateId(null);
      setModal("");

      setMessage(
        "Artwork uploaded. Final print suitability will be checked separately."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Artwork upload failed."
      );
    } finally {
      setUploading(false);
    }
  }

  async function persistDesign() {
    if (!designName.trim()) {
      throw new Error(
        "Enter a name for your design."
      );
    }

    if (
      designMethod !== "upload" &&
      !editor.validation.isValid
    ) {
      throw new Error(
        "Resolve the artwork validation errors."
      );
    }

    if (
      designMethod === "upload" &&
      !uploadedArtwork?.id
    ) {
      throw new Error(
        "Upload your artwork first."
      );
    }

    const versionPayload = {
      widthMm: Number(configuration.widthMm),

      heightMm: Number(configuration.heightMm),

      editorJson:
        designMethod === "upload"
          ? {}
          : editor.exportJSON(),

      productConfiguration:
        buildPricingPayload(configuration),

      artworkIds:
        uploadedArtwork
          ? [uploadedArtwork.id]
          : [],
    };

    let currentDesignId = designId;
    let version;

    if (!currentDesignId) {
      const result = await createDesign({
        productId: product.id,
        name: designName.trim(),
        designMethod,

        ...(templateId
          ? { templateId }
          : {}),
      });

      const design =
        result.design || result;

      currentDesignId =
        design.id || result.designId;

      if (!currentDesignId) {
        throw new Error(
          "Design ID was not returned."
        );
      }

      setDesignId(currentDesignId);

      version =
        result.version ||
        result.designVersion ||
        result.latestVersion;

      if (!version?.id) {
        version = await createDesignVersion(
          currentDesignId,
          versionPayload
        );
      }
    } else {
      version = await createDesignVersion(
        currentDesignId,
        versionPayload
      );
    }

    const savedVersion =
      version.version ||
      version.designVersion ||
      version;

    const versionId =
      savedVersion.id ||
      savedVersion.designVersionId;

    if (!versionId) {
      throw new Error(
        "Design version ID was not returned."
      );
    }

    setDesignVersionId(versionId);

    return {
      designId: currentDesignId,
      designVersionId: versionId,
    };
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await persistDesign();

      setMessage(
        "Your artwork has been saved."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to save artwork."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleAddToCart() {
    setAdding(true);
    setError("");
    setMessage("");

    try {
      if (!pricing) {
        throw new Error(
          "Product pricing is unavailable."
        );
      }

      const saved = await persistDesign();

      await addDesignToCart({
        ...buildPricingPayload(configuration),

        designVersionId:
          saved.designVersionId,
      });

      navigate("/cart");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to add artwork to cart."
      );
    } finally {
      setAdding(false);
    }
  }

  const printSize = getPrintDimensions(
    configuration.widthMm,
    configuration.heightMm,
    product.bleed_mm ?? 3,
    product.print_dpi || 300
  );

  const canSave =
    designMethod === "upload"
      ? Boolean(uploadedArtwork?.id)
      : editor.ready &&
        editor.validation.isValid;

  return (
    <div className="min-h-screen
      bg-background">

      {/* STUDIO HEADER */}

      <header className="bg-primary
        px-4 py-4 text-white">

        <div className="flex flex-wrap
          items-center gap-4">

          <button
            type="button"
            title="Back to configuration"
            onClick={() =>
              navigate(
                `/products/${product.slug}`
              )
            }
          >
            <ArrowLeft size={22} />
          </button>

          <Layers size={28} />

          <div className="flex-1">
            <h1 className="text-lg font-bold">
              PrintForge Studio
            </h1>

            <p className="text-xs
              text-white/70">

              {product.name}
            </p>
          </div>

          <button
            type="button"
            disabled={!editor.ready}
            onClick={() =>
              setModal("preview")
            }
            className="flex items-center
              gap-2 text-sm"
          >
            <Eye size={18} />
            Preview
          </button>

          <button
            type="button"
            disabled={busy || !canSave}
            onClick={handleSave}
            className="flex items-center
              gap-2 rounded-lg border
              border-white/30 px-4 py-3
              text-sm disabled:opacity-40"
          >
            <Save size={17} />

            {saving
              ? "Saving..."
              : "Save design"}
          </button>

          <Button
            variant="secondary"
            disabled={
              busy ||
              !canSave ||
              pricingLoading ||
              !pricing
            }
            loading={adding}
            onClick={handleAddToCart}
          >
            <ShoppingCart size={18} />
            Add to cart
          </Button>
        </div>
      </header>

      {/* DESIGN INFORMATION */}

      <div className="flex flex-wrap
        items-center gap-4 border-b
        border-line bg-white px-4 py-3">

        <input
          aria-label="Design name"
          value={designName}
          onChange={(event) =>
            setDesignName(event.target.value)
          }
          maxLength={150}
          className="min-w-0 flex-1
            rounded-lg border border-line
            px-3 py-2 text-sm font-medium
            outline-none focus:border-accent"
        />

        {designVersionId && (
          <span className="flex items-center
            gap-1 text-xs text-accent">

            <CheckCircle2 size={15} />
            Saved version available
          </span>
        )}

        <span className="text-sm text-muted">
          {configuration.quantity} units
        </span>

        <strong className="text-primary">
          {pricing
            ? formatCurrency(
                pricing.totalAmount,
                pricing.currency
              )
            : "Calculating..."}
        </strong>
      </div>

      {/* STATUS MESSAGES */}

      {error && (
        <div className="flex items-center
          gap-3 border-b border-red-200
          bg-red-50 px-4 py-3
          text-sm text-danger">

          <AlertCircle size={18} />

          <span className="flex-1">
            {error}
          </span>

          <button
            type="button"
            onClick={() => setError("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {message && (
        <div className="flex items-center
          gap-3 bg-accent-light px-4
          py-3 text-sm text-accent">

          <CheckCircle2 size={18} />

          <span className="flex-1">
            {message}
          </span>

          <button
            type="button"
            onClick={() => setMessage("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* UPLOADED ARTWORK */}

      {designMethod === "upload" &&
        uploadedArtwork && (
        <div className="flex flex-wrap
          items-center gap-3 border-b
          border-line bg-white p-4">

          <UploadCloud
            size={24}
            className="text-accent"
          />

          <div className="flex-1">
            <p className="font-medium text-primary">
              Uploaded artwork selected
            </p>

            <p className="text-xs text-muted">
              {uploadedArtwork.original_file_name ||
                uploadFile?.name}
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setUploadedArtwork(null);
              setDesignMethod("editor");
            }}
          >
            Switch to editor
          </Button>
        </div>
      )}

      {/* EDITOR WORKSPACE */}

      <EditorToolbar editor={editor} />

      <div className="flex min-h-[600px]
        flex-col lg:flex-row">

        <EditorSidebar
          editor={editor}
          onTemplates={() =>
            setModal("templates")
          }
          onUpload={() =>
            setModal("upload")
          }
          onError={setError}
        />

        <EditorCanvas
          editor={editor}
          dimensions={dimensions}
        />

        <EditorProperties
          editor={editor}
          product={product}
          dimensions={dimensions}
        />
      </div>

      {/* BOTTOM STATUS BAR */}

      <div className="flex flex-wrap
        items-center justify-between
        gap-3 border-t border-line
        bg-white px-4 py-3 text-xs
        text-muted">

        <span>
          {editor.layers.length} artwork objects
        </span>

        <span>
          Target print size:{" "}
          {printSize.width} ×{" "}
          {printSize.height} px
        </span>

        <span>
          {product.print_dpi || 300} DPI
          · {product.bleed_mm ?? 3} mm bleed
        </span>
      </div>

      {/* PREVIEW MODAL */}

      {modal === "preview" && (
        <EditorPreview
          editor={editor}
          dimensions={dimensions}
          onClose={() => setModal("")}
        />
      )}

      {/* TEMPLATE MODAL */}

      {modal === "templates" && (
        <EditorModal
          title="Choose a design template"
          onClose={() => setModal("")}
        >
          {templatesLoading ? (
            <Loader message="Loading templates..." />
          ) : !templates.length ? (
            <EmptyState
              icon={LayoutTemplate}
              title="No templates available"
              description="Create your own design using the artwork editor."
              actionLabel="Create design"
              onAction={() => setModal("")}
            />
          ) : (
            <div className="grid grid-cols-1
              gap-4 sm:grid-cols-2">

              {templates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() =>
                    handleTemplate(template.id)
                  }
                  className="rounded-xl border
                    border-line p-5 text-left
                    hover:border-accent"
                >
                  <LayoutTemplate
                    size={36}
                    className="mb-4 text-accent"
                  />

                  <p className="font-semibold">
                    {template.name}
                  </p>

                  <p className="mt-2
                    text-xs text-muted">

                    {template.width_mm} ×{" "}
                    {template.height_mm} mm
                  </p>

                  <p className="mt-2
                    text-xs text-muted">

                    {template.description}
                  </p>
                </button>
              ))}
            </div>
          )}
        </EditorModal>
      )}

      {/* ARTWORK UPLOAD MODAL */}

      {modal === "upload" && (
        <EditorModal
          title="Upload finished artwork"
          onClose={() => setModal("")}
        >
          <div className="rounded-xl
            border-2 border-dashed
            border-line bg-background
            p-8 text-center">

            <UploadCloud
              size={40}
              className="mx-auto text-accent"
            />

            <p className="mt-4 font-medium">
              Select your artwork file
            </p>

            <p className="mt-2 text-xs text-muted">
              PDF, SVG, AI, PNG or JPG
              · Maximum 20 MB
            </p>

            <input
              type="file"
              accept=".pdf,.svg,.ai,.png,.jpg,.jpeg"
              onChange={(event) =>
                setUploadFile(
                  event.target.files?.[0] || null
                )
              }
              className="mt-5 max-w-full
                text-sm"
            />
          </div>

          {uploadFile && (
            <p className="mt-3 text-sm text-muted">
              Selected: {uploadFile.name}
            </p>
          )}

          <div className="mt-5 flex
            justify-end gap-3">

            <Button
              variant="outline"
              onClick={() => setModal("")}
            >
              Cancel
            </Button>

            <Button
              loading={uploading}
              disabled={!uploadFile}
              onClick={handleArtworkUpload}
            >
              Upload artwork
            </Button>
          </div>
        </EditorModal>
      )}
    </div>
  );
}

export default function ArtworkEditorPage() {
  const { productId } = useParams();

  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const initialMethod =
    searchParams.get("method") || "editor";

  const configuration =
    useConfigurationStore(
      (state) =>
        state.configurations[productId]
    );

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      setLoading(true);
      setError("");

      try {
        let page = 1;
        let found = null;

        while (!found) {
          const result = await getProducts({
            page,
            limit: 50,
          });

          const products =
            result.products || [];

          found = products.find(
            (item) => item.id === productId
          );

          if (
            found ||
            products.length < 50 ||
            page >= 20
          ) {
            break;
          }

          page += 1;
        }

        if (!found) {
          throw new Error("Product not found.");
        }

        const details =
          await getProductDetails(found.slug);

        if (active) {
          setProduct(
            normalizeProductDetails(details)
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            err.message
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (configuration) {
      loadProduct();
    }

    return () => {
      active = false;
    };
  }, [productId, configuration]);

  if (!configuration) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={Layers}
          title="Configure your product first"
          description="Select your product dimensions, material and quantity before creating artwork."
          actionLabel="Browse products"
          onAction={() =>
            navigate("/products")
          }
        />
      </div>
    );
  }

  if (loading) {
    return (
      <Loader
        fullPage
        message="Preparing PrintForge Studio..."
      />
    );
  }

  if (error || !product) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={AlertCircle}
          title="Unable to open editor"
          description={error}
          actionLabel="Browse products"
          onAction={() =>
            navigate("/products")
          }
        />
      </div>
    );
  }

  return (
    <ArtworkWorkspace
      key={productId}
      product={product}
      configuration={configuration}
      initialMethod={initialMethod}
    />
  );
}
