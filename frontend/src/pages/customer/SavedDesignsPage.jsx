import {
  useState,
} from "react";

import {
  Link,
} from "react-router-dom";

import {
  Palette,
  Search,
  ArrowRight,
} from "lucide-react";

import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
import OrderStatus from "../../components/account/OrderStatus";

import useAccountData from "../../hooks/useAccountData";

import {
  getSavedDesigns,
  getSavedDesign,
  extractList,
  formatDate,
} from "../../services/account.service";

import {
  getErrorMessage,
} from "../../utils/checkoutUtils";

export default function SavedDesignsPage() {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");

  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(
    () => getSavedDesigns({
      page: 1,
      limit: 100,
    })
  );

  const designs = extractList(data, "designs");

  const filtered = designs.filter((design) =>
    String(design.name || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  async function viewDesign(id) {
    setBusy(id);
    setActionError("");

    try {
      const result = await getSavedDesign(id);

      setSelected(result.design || result);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap
        items-center justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold text-primary">
            Saved designs
          </h1>

          <p className="mt-2 text-muted">
            Manage your personalised artwork.
          </p>
        </div>

        <Link
          to="/products"
          className="rounded-lg bg-primary
            px-4 py-3 text-sm text-white"
        >
          Create new design
        </Link>
      </div>

      <div className="flex items-center gap-3
        rounded-lg border border-line
        bg-white px-4">

        <Search size={18} className="text-muted" />

        <input
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Search designs..."
          className="w-full py-3 outline-none"
        />
      </div>

      {actionError && (
        <p className="text-sm text-danger">
          {actionError}
        </p>
      )}

      {selected && (
        <section className="rounded-xl border
          border-line bg-white p-5">

          <div className="flex justify-between gap-3">
            <h2 className="font-semibold text-primary">
              {selected.name}
            </h2>

            <button
              onClick={() => setSelected(null)}
              className="text-sm text-accent"
            >
              Close
            </button>
          </div>

          <p className="mt-3 text-sm text-muted">
            Design method: {selected.design_method}
          </p>

          <p className="mt-2 text-sm text-muted">
            Last updated: {formatDate(selected.updated_at)}
          </p>

          <div className="mt-3">
            <OrderStatus status={selected.status} />
          </div>
        </section>
      )}

      {loading ? (
        <Loader message="Loading designs..." />
      ) : error ? (
        <div className="rounded-lg bg-red-50 p-4">
          <p className="text-danger">{error}</p>

          <button
            onClick={reload}
            className="mt-2 text-accent underline"
          >
            Try again
          </button>
        </div>
      ) : !filtered.length ? (
        <div className="rounded-xl border
          border-line bg-white p-10 text-center">

          <Palette
            size={36}
            className="mx-auto text-muted"
          />

          <p className="mt-4 font-semibold text-primary">
            No designs found
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1
          gap-4 sm:grid-cols-2 xl:grid-cols-3">

          {filtered.map((design) => {
            const preview =
              design.previewUrl ||
              design.preview_url ||
              design.latestVersion?.previewUrl;

            return (
              <article
                key={design.id}
                className="overflow-hidden rounded-xl
                  border border-line bg-white"
              >
                <div className="flex aspect-video
                  items-center justify-center
                  bg-primary-light">

                  {preview ? (
                    <img
                      src={preview}
                      alt={design.name}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Palette
                      size={42}
                      className="text-primary"
                    />
                  )}
                </div>

                <div className="space-y-3 p-4">
                  <h3 className="font-semibold text-primary">
                    {design.name}
                  </h3>

                  <p className="text-xs text-muted">
                    {design.products?.name ||
                      design.product?.name ||
                      "Custom artwork"}
                  </p>

                  <OrderStatus status={design.status} />

                  <p className="text-xs text-muted">
                    Updated {formatDate(design.updated_at)}
                  </p>

                  <Button
                    fullWidth
                    size="sm"
                    variant="outline"
                    loading={busy === design.id}
                    disabled={Boolean(busy)}
                    onClick={() =>
                      viewDesign(design.id)
                    }
                  >
                    View design
                    <ArrowRight size={15} />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}