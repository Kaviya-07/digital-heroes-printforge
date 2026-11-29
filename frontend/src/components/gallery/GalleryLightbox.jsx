import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import {
  X,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from "lucide-react";

import ProductImage from "../common/ProductImage";

export default function GalleryLightbox({
  items,
  activeIndex,
  onChange,
  onClose,
}) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  const item = items[activeIndex];

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    closeRef.current?.focus();

    return () => {
      document.body.style.overflow =
        previousOverflow;

      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  function previous() {
    onChange(
      (activeIndex - 1 + items.length) %
        items.length
    );
  }

  function next() {
    onChange(
      (activeIndex + 1) % items.length
    );
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      previous();
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      next();
    }
  }

  if (!item) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="gallery-preview-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={handleKeyDown}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto
        max-h-[92vh] w-[94vw] max-w-5xl
        overflow-y-auto rounded-2xl bg-white
        p-0 shadow-2xl backdrop:bg-black/80"
    >
      <div className="relative">
        <div className="flex items-center
          justify-between border-b border-line
          px-5 py-3">

          <p className="text-sm text-muted">
            Image {activeIndex + 1} of {items.length}
          </p>

          <button
            ref={closeRef}
            type="button"
            aria-label="Close image preview"
            onClick={onClose}
            className="rounded-full p-2
              hover:bg-background"
          >
            <X size={22} />
          </button>
        </div>

        <div className="relative bg-background">
          <ProductImage
            src={item.image}
            alt={item.title}
            className="h-[45vh] w-full
              sm:h-[55vh] [&_img]:object-contain"
          />

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={previous}
                aria-label="Previous image"
                className="absolute left-3 top-1/2
                  flex h-10 w-10 -translate-y-1/2
                  items-center justify-center
                  rounded-full bg-white shadow"
              >
                <ChevronLeft size={23} />
              </button>

              <button
                type="button"
                onClick={next}
                aria-label="Next image"
                className="absolute right-3 top-1/2
                  flex h-10 w-10 -translate-y-1/2
                  items-center justify-center
                  rounded-full bg-white shadow"
              >
                <ChevronRight size={23} />
              </button>
            </>
          )}
        </div>

        <div className="flex flex-col gap-4
          p-5 sm:flex-row sm:items-center
          sm:justify-between">

          <div>
            <p className="text-xs font-semibold
              uppercase tracking-wider text-accent">
              {item.categoryName}
            </p>

            <h2
              id="gallery-preview-title"
              className="mt-1 text-xl
                font-semibold text-ink"
            >
              {item.title}
            </h2>

            <p className="mt-2 max-w-xl
              text-sm text-muted">
              {item.description}
            </p>
          </div>

          {item.productSlug && (
            <Link
              to={`/products/${item.productSlug}`}
              onClick={onClose}
              className="inline-flex shrink-0
                items-center justify-center gap-2
                rounded-lg bg-primary px-5 py-3
                text-sm font-medium text-white"
            >
              View product
              <ArrowRight size={16} />
            </Link>
          )}
        </div>
      </div>
    </dialog>
  );
}
