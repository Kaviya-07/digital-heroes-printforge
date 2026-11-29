    import { Maximize2 } from "lucide-react";
import ProductImage from "../common/ProductImage";

export default function GalleryCard({
  item,
  onPreview,
}) {
  return (
    <article
      className="group overflow-hidden rounded-xl
        border border-line bg-white transition
        hover:shadow-lg"
    >
      <button
        type="button"
        onClick={() => onPreview(item)}
        aria-label={`Preview ${item.title}`}
        className="relative block w-full overflow-hidden"
      >
        <ProductImage
          src={item.image}
          alt={item.title}
          className="aspect-[4/3] w-full
            transition duration-500
            group-hover:scale-105"
        />

        <div className="absolute inset-0
          bg-black/0 transition
          group-hover:bg-black/25" />

        <span className="absolute bottom-3 right-3
          flex h-10 w-10 items-center justify-center
          rounded-full bg-white/90 text-primary
          shadow-sm transition
          group-hover:bg-white">

          <Maximize2 size={18} />
        </span>
      </button>

      <div className="p-4">
        <p className="text-[11px] font-semibold
          uppercase tracking-wider text-accent">
          {item.categoryName}
        </p>

        <h3 className="mt-2 font-semibold text-ink">
          {item.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-sm
          leading-relaxed text-muted">
          {item.description}
        </p>
      </div>
    </article>
  );
}