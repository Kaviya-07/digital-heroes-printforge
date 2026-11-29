
import { Link } from "react-router-dom";

import {
  ArrowRight,
  Settings2,
} from "lucide-react";

import ProductImage from
  "../components/common/ProductImage.jsx";

import Loader from "../components/common/Loader.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import SectionHeading from "./SectionHeading";

import {
  divisionContent,
} from "../constants/homeContent.js";

export default function FeaturedProducts({
  products = [],
  loading = false,
  error = "",
  onRetry,
}) {
  return (
    <section className="border-y border-line bg-white">

      <div className="page-container py-12 lg:py-16">

        <SectionHeading
          eyebrow="Discover our collection"
          title="Featured products"
          description="Explore our featured custom printing products."
          action={
            <Link
              to="/products"
              className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-accent"
            >
              View all products
              <ArrowRight size={17} />
            </Link>
          }
        />

        {loading ? (

          <Loader message="Loading featured products..." />

        ) : error ? (

          <EmptyState
            title="Unable to load products"
            description={error}
            actionLabel="Try again"
            onAction={onRetry}
          />

        ) : products.length === 0 ? (

          <EmptyState
            title="No featured products"
            description="Explore our complete product catalogue."
          />

        ) : (

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

            {products.map(product => {

              const division =
                product.categories?.divisions;

              const fallbackImage =
                divisionContent[
                  division?.slug
                ]?.image;

              return (

                <article
                  key={product.id}
                  className="
                    group flex flex-col
                    overflow-hidden rounded-xl
                    border border-line bg-white
                    transition-shadow
                    hover:shadow-lg
                  "
                >

                  <Link
                    to={`/products/${product.slug}`}
                  >

                    <ProductImage
                      src={
                        product.image_url ||
                        fallbackImage
                      }
                      alt={product.name}
                      className="aspect-[4/3]"
                    />

                  </Link>

                  <div className="flex flex-1 flex-col p-5">

                    <p className="text-xs font-medium text-accent">
                      {
                        division?.name ||
                        product.categories?.name ||
                        "Custom printing"
                      }
                    </p>

                    <Link
                      to={`/products/${product.slug}`}
                      className="mt-2 text-base font-semibold text-primary hover:text-accent"
                    >
                      {product.name}
                    </Link>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
                      {
                        product.short_description ||
                        product.description
                      }
                    </p>

                    <div className="mt-4 space-y-1 text-xs text-muted">

                      <p>
                        Minimum quantity:{" "}
                        {product.minimum_quantity}
                      </p>

                      <p>
                        Production:{" "}
                        {product.production_days} days
                        estimated
                      </p>

                    </div>

                    <div className="mt-auto pt-5">

                      <Link
                        to={`/products/${product.slug}`}
                        className="
                          flex items-center
                          justify-center gap-2
                          rounded-lg bg-primary
                          px-4 py-3 text-sm
                          font-medium text-white
                          hover:bg-primary-dark
                        "
                      >

                        <Settings2 size={16} />

                        Configure product

                      </Link>

                    </div>

                  </div>

                </article>

              );

            })}

          </div>

        )}

      </div>

    </section>
  );
}
