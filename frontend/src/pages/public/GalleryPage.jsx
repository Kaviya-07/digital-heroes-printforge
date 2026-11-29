import { useEffect, useState } from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import {
  ChevronRight,
  ArrowRight,
  Images,
} from "lucide-react";

import GalleryCard from "../../components/gallery/GalleryCard";
import GalleryLightbox from "../../components/gallery/GalleryLightbox";
import EmptyState from "../../components/common/EmptyState";

import { getGalleryCategories, getPublicGallery } from "../../services/templateGallery.service";

export default function GalleryPage() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const selectedCategory =
    searchParams.get("category") || "all";

  const [activeIndex, setActiveIndex] =
    useState(null);
  const [categories, setCategories] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getGalleryCategories(),
      getPublicGallery({ page: 1, limit: 50, ...(selectedCategory !== "all" ? { categorySlug: selectedCategory } : {}) }),
    ]).then(([categoryData, gallery]) => {
      if (!active) return;
      setCategories(categoryData);
      setFilteredItems((gallery.items || []).map(item => ({
        ...item,
        image: item.image_url,
        category: item.gallery_categories?.slug,
        categoryName: item.gallery_categories?.name,
        productSlug: item.products?.slug,
      })));
      setError("");
    }).catch(() => { if (active) setError("The gallery is temporarily unavailable."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedCategory]);

  function changeCategory(category) {
    setActiveIndex(null);

    setSearchParams(
      category === "all"
        ? {}
        : { category }
    );
  }

  function openPreview(item) {
    const index = filteredItems.findIndex(
      (entry) => entry.id === item.id
    );

    if (index >= 0) {
      setActiveIndex(index);
    }
  }

  return (
    <div className="min-h-screen bg-background">

      {/* GALLERY HERO */}

      <section className="border-b border-line
        bg-primary-light">

        <div className="page-container py-9 sm:py-14">
          <div className="flex items-center gap-2
            text-xs text-muted">

            <Link to="/" className="hover:text-accent">
              Home
            </Link>

            <ChevronRight size={13} />

            <span className="text-primary">
              Gallery
            </span>
          </div>

          <div className="mx-auto max-w-3xl
            py-7 text-center">

            <p className="mb-3 text-xs font-semibold
              uppercase tracking-widest text-accent">
              Our printing capabilities
            </p>

            <h1 className="text-4xl font-bold
              tracking-tight text-primary
              sm:text-5xl">
              Made with precision.
            </h1>

            <p className="mx-auto mt-4 max-w-xl
              text-sm leading-relaxed text-muted
              sm:text-base">

              Explore personalised products,
              creative printing possibilities and
              specialist manufacturing solutions.
            </p>
          </div>
        </div>
      </section>

      {/* GALLERY FILTERS */}

      <section className="page-container py-9 sm:py-12">
        <div className="flex flex-wrap
          justify-center gap-2">

          {[{ slug: "all", name: "All" }, ...categories].map((category) => (
            <button
              key={category.slug}
              type="button"
              aria-pressed={
                selectedCategory === category.slug
              }
              onClick={() =>
                changeCategory(category.slug)
              }
              className={`rounded-full border
                px-4 py-2.5 text-xs font-medium
                transition sm:text-sm ${
                  selectedCategory === category.slug
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-white text-muted hover:border-accent hover:text-accent"
                }`}
            >
              {category.name}
            </button>
          ))}
        </div>

        <div className="my-6 flex items-center
          justify-between">

          <p className="text-sm text-muted">
            Showing {filteredItems.length}{" "}
            {filteredItems.length === 1
              ? "example"
              : "examples"}
          </p>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted">Loading gallery…</div>
        ) : error ? (
          <EmptyState icon={Images} title="Gallery unavailable" description={error} />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={Images}
            title="No gallery images found"
            description="Select another product division."
            actionLabel="View all images"
            onAction={() => changeCategory("all")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5
            sm:grid-cols-2 lg:grid-cols-3
            xl:grid-cols-4">

            {filteredItems.map((item) => (
              <GalleryCard
                key={item.id}
                item={item}
                onPreview={openPreview}
              />
            ))}
          </div>
        )}

        {/* CALL TO ACTION */}

        <div className="mt-12 flex flex-col gap-6
          rounded-2xl bg-primary p-7 text-white
          sm:p-10 lg:flex-row
          lg:items-center lg:justify-between">

          <div>
            <p className="mb-2 text-xs font-semibold
              uppercase tracking-widest text-emerald-200">
              Start your next project
            </p>

            <h2 className="text-2xl font-bold sm:text-3xl">
              Turn your ideas into print.
            </h2>

            <p className="mt-3 max-w-xl
              text-sm leading-relaxed text-white/75">

              Choose a product, personalise your artwork
              and get instant pricing based on your
              requirements.
            </p>
          </div>

          <Link
            to="/products"
            className="inline-flex shrink-0
              items-center justify-center gap-2
              rounded-lg bg-white px-6 py-3
              text-sm font-semibold text-primary
              hover:bg-primary-light"
          >
            Explore products
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {activeIndex !== null && (
        <GalleryLightbox
          items={filteredItems}
          activeIndex={activeIndex}
          onChange={setActiveIndex}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </div>
  );
}
