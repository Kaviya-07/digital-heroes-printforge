
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

import ProductImage from
  "../components/common/ProductImage.jsx";

import Loader from "../components/common/Loader.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import SectionHeading from "./SectionHeading";

import {
  divisionContent,
} from "../constants/homeContent.js";

export default function DivisionSection({
  divisions = [],
  loading = false,
  error = "",
  onRetry,
}) {
  return (
    <section className="page-container py-12 lg:py-16">

      <SectionHeading
        eyebrow="Our specialist divisions"
        title="Explore our products"
        description="Find the right printing solution for your business, event or personal project."
        centered
      />

      {loading ? (

        <Loader message="Loading product divisions..." />

      ) : error ? (

        <EmptyState
          title="Unable to load divisions"
          description={error}
          actionLabel="Try again"
          onAction={onRetry}
        />

      ) : divisions.length === 0 ? (

        <EmptyState
          title="No product divisions available"
        />

      ) : (

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {divisions.map(division => {

            const content =
              divisionContent[division.slug];

            return (
              <Link
                key={division.id}
                to={`/products?division=${division.slug}`}
                className="
                  group overflow-hidden
                  rounded-xl border border-line
                  bg-white transition-all
                  hover:-translate-y-1
                  hover:shadow-lg
                "
              >

                <ProductImage
                  src={
                    division.image_url ||
                    content?.image
                  }
                  alt={division.name}
                  className="aspect-[16/10]"
                />

                <div className="flex items-start justify-between gap-3 p-5">

                  <div>

                    <h3 className="text-lg font-semibold text-primary">
                      {division.name}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-muted">
                      {
                        division.description ||
                        content?.description
                      }
                    </p>

                  </div>

                  <div className="rounded-full bg-primary-light p-2 text-primary transition-colors group-hover:bg-primary group-hover:text-white">

                    <ArrowUpRight size={18} />

                  </div>

                </div>

              </Link>
            );

          })}

        </div>

      )}

    </section>
  );
}
