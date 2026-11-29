import { useEffect, useMemo, useState } from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import {
  ChevronRight,
  PackageSearch,
  AlertCircle,
  X,
} from "lucide-react";

import ProductCard from "../../components/products/ProductCard";
import ProductFilters from "../../components/products/ProductFilters";
import ProductToolbar from "../../components/products/ProductToolbar";
import Pagination from "../../components/products/Pagination";

import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import Button from "../../components/common/Button";

import {
  getProducts,
  getDivisions,
  getCategories,
} from "../../services/product.service";

const PAGE_SIZE = 9;

function sortProducts(products, sort) {
  const items = [...products];

  switch (sort) {
    case "name-asc":
      return items.sort((a, b) =>
        a.name.localeCompare(b.name)
      );

    case "name-desc":
      return items.sort((a, b) =>
        b.name.localeCompare(a.name)
      );

    case "quantity":
      return items.sort(
        (a, b) =>
          a.minimum_quantity - b.minimum_quantity
      );

    case "production":
      return items.sort(
        (a, b) =>
          a.production_days - b.production_days
      );

    default:
      return items.sort(
        (a, b) =>
          Number(Boolean(b.is_featured)) -
          Number(Boolean(a.is_featured))
      );
  }
}

export default function ProductsPage() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const division = searchParams.get("division") || "";
  const category = searchParams.get("category") || "";
  const search = searchParams.get("search") || "";
  const featured = searchParams.get("featured") || "";
  const sort = searchParams.get("sort") || "featured";

  const requestedPage = Math.max(
    1,
    Number.parseInt(searchParams.get("page"), 10) || 1
  );

  const [products, setProducts] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [retry, setRetry] = useState(0);

  const [showFilters, setShowFilters] =
    useState(false);

  const filters = {
    division,
    category,
    search,
    featured,
  };

  function updateFilters(updates) {
    const next = new URLSearchParams(searchParams);

    Object.entries(updates).forEach(([key, value]) => {
      if (value === "" || value === null) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });

    if (!Object.hasOwn(updates, "page")) {
      next.delete("page");
    }

    setSearchParams(next);
  }

  function resetFilters() {
    setSearchParams({});
  }

  useEffect(() => {
    let active = true;

    getDivisions()
      .then((data) => {
        if (active) {
          setDivisions(
            Array.isArray(data)
              ? data
              : data.divisions || []
          );
        }
      })
      .catch(() => {
        if (active) {
          setFilterError(
            "Product divisions could not be loaded."
          );
        }
      });

    return () => {
      active = false;
    };
  }, [retry]);

  useEffect(() => {
    let active = true;

    getCategories(division)
      .then((data) => {
        if (active) {
          setCategories(
            Array.isArray(data)
              ? data
              : data.categories || []
          );
        }
      })
      .catch(() => {
        if (active) {
          setCategories([]);
        }
      });

    return () => {
      active = false;
    };
  }, [division, retry]);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoading(true);
      setError("");

      try {
        const params = {
          page: 1,
          limit: 20,
        };

        if (division) params.division = division;
        if (category) params.category = category;
        if (search) params.search = search;
        if (featured) params.featured = featured;

        const first = await getProducts(params);

        let items = first.products || [];

        const totalPages =
          first.pagination?.totalPages ??
          first.totalPages ??
          Math.ceil(
            (first.pagination?.total ??
              first.total ??
              items.length) / params.limit
          );

        for (
          let nextPage = 2;
          nextPage <= totalPages && active;
          nextPage++
        ) {
          const result = await getProducts({
            ...params,
            page: nextPage,
          });

          items = [...items, ...(result.products || [])];
        }

        if (active) {
          setProducts(items);
        }
      } catch (err) {
        if (active) {
          setProducts([]);

          setError(
            err.response?.data?.message ||
              "Unable to load products. Please try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, [division, category, search, featured, retry]);

  const sortedProducts = useMemo(
    () => sortProducts(products, sort),
    [products, sort]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(sortedProducts.length / PAGE_SIZE)
  );

  const page = Math.min(requestedPage, totalPages);

  const visibleProducts = sortedProducts.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const selectedDivision = divisions.find(
    (item) => item.slug === division
  );

  const selectedCategory = categories.find(
    (item) => item.slug === category
  );

  const activeFilters = [
    division && {
      key: "division",
      label: selectedDivision?.name || division,
    },

    category && {
      key: "category",
      label: selectedCategory?.name || category,
    },

    search && {
      key: "search",
      label: `Search: ${search}`,
    },

    featured && {
      key: "featured",
      label: "Featured products",
    },
  ].filter(Boolean);

  function changePage(nextPage) {
    updateFilters({ page: nextPage });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  return (
    <div className="min-h-screen bg-background">

      {/* PAGE INTRODUCTION */}

      <section className="border-b border-line
        bg-primary-light">

        <div className="page-container py-9 sm:py-12">
          <div className="mb-5 flex items-center
            gap-2 text-xs text-muted">

            <Link
              to="/"
              className="hover:text-accent"
            >
              Home
            </Link>

            <ChevronRight size={13} />

            <span className="text-primary">
              Products
            </span>
          </div>

          <p className="mb-3 text-xs font-semibold
            uppercase tracking-widest text-accent">
            PrintForge product catalogue
          </p>

          <h1 className="text-3xl font-bold
            tracking-tight text-primary sm:text-4xl">

            {selectedDivision?.name ||
              "Explore our products"}
          </h1>

          <p className="mt-3 max-w-2xl text-sm
            leading-relaxed text-muted sm:text-base">

            {selectedDivision?.description ||
              "Discover professional printing products, personalised artwork and precision manufacturing for your business, events and creative projects."}
          </p>
        </div>
      </section>

      {/* CATALOGUE */}

      <section className="page-container py-8 sm:py-10">
        <div className="grid items-start gap-6
          lg:grid-cols-[250px_minmax(0,1fr)]">

          <div
            className={
              showFilters
                ? "block"
                : "hidden lg:block"
            }
          >
            <ProductFilters
              divisions={divisions}
              categories={categories}
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
            />

            {filterError && (
              <p className="mt-3 text-xs text-danger">
                {filterError}
              </p>
            )}
          </div>

          <div className="min-w-0">
            <ProductToolbar
              key={search}
              search={search}
              sort={sort}
              total={products.length}
              onSearch={(value) =>
                updateFilters({ search: value })
              }
              onSort={(value) =>
                updateFilters({ sort: value })
              }
              onToggleFilters={() =>
                setShowFilters(!showFilters)
              }
            />

            {activeFilters.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {activeFilters.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      updateFilters(
                        item.key === "division"
                          ? {
                              division: "",
                              category: "",
                            }
                          : { [item.key]: "" }
                      )
                    }
                    className="flex items-center gap-2
                      rounded-full bg-accent-light
                      px-3 py-1.5 text-xs text-accent"
                  >
                    {item.label}
                    <X size={13} />
                  </button>
                ))}

                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-2 text-xs
                    text-muted hover:text-accent"
                >
                  Clear all
                </button>
              </div>
            )}

            <div className="mt-6">
              {loading ? (
                <div className="rounded-xl border
                  border-line bg-white py-20">
                  <Loader message="Loading products..." />
                </div>
              ) : error ? (
                <div className="rounded-xl border
                  border-line bg-white p-10 text-center">

                  <AlertCircle
                    size={32}
                    className="mx-auto text-danger"
                  />

                  <h2 className="mt-4 font-semibold">
                    Unable to load products
                  </h2>

                  <p className="my-3 text-sm text-muted">
                    {error}
                  </p>

                  <Button
                    onClick={() => setRetry((n) => n + 1)}
                  >
                    Try again
                  </Button>
                </div>
              ) : visibleProducts.length === 0 ? (
                <EmptyState
                  icon={PackageSearch}
                  title="No products found"
                  description="Try another search or remove some filters."
                  actionLabel="Clear filters"
                  onAction={resetFilters}
                />
              ) : (
                <>
                  <div className="grid grid-cols-1
                    gap-5 sm:grid-cols-2
                    xl:grid-cols-3">

                    {visibleProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                      />
                    ))}
                  </div>

                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onChange={changePage}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}