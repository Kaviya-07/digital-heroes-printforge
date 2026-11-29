
import { useState } from "react";
import { ImageIcon } from "lucide-react";

export default function ProductImage({
  src,
  alt = "Product image",
  className = "",
  priority = false,
}) {
  const [failedSource, setFailedSource] =
    useState(null);

  const unavailable =
    !src || failedSource === src;

  return (
    <div
      className={`
        relative overflow-hidden
        bg-primary-light
        ${className}
      `}
    >
      {unavailable ? (
        <div
          role="img"
          aria-label={alt}
          className="
            flex h-full min-h-32
            flex-col items-center
            justify-center gap-3
            p-5 text-center
          "
        >
          <ImageIcon
            size={38}
            strokeWidth={1.2}
            className="text-primary/40"
          />

          <span className="text-xs text-muted">
            {alt}
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={
            priority ? "eager" : "lazy"
          }
          fetchPriority={
            priority ? "high" : "auto"
          }
          onError={() =>
            setFailedSource(src)
          }
          className="
            h-full w-full object-cover
            transition-transform duration-500
            group-hover:scale-105
          "
        />
      )}
    </div>
  );
}
