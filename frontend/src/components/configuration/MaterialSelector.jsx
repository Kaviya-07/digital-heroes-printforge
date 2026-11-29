import { CheckCircle2, Layers } from "lucide-react";

export default function MaterialSelector({
  materials,
  value,
  onChange,
  error,
}) {
  return (
    <div className="space-y-3">

      <div>
        <h3 className="font-semibold text-ink">
          Material
        </h3>

        <p className="mt-1 text-xs text-muted">
          Select your preferred printing material.
        </p>
      </div>

      <div className="grid grid-cols-1
        gap-3 sm:grid-cols-2">

        {materials.map((material) => {
          const selected =
            value === material.materialId;

          return (
            <button
              key={material.materialId}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onChange(material.materialId)
              }
              className={`relative rounded-xl
                border p-4 text-left transition ${
                  selected
                    ? "border-accent bg-accent-light ring-1 ring-accent"
                    : "border-line bg-white hover:border-accent"
                }`}
            >
              <div className="flex items-center
                justify-between gap-2">

                <Layers
                  size={20}
                  className="text-primary"
                />

                {selected && (
                  <CheckCircle2
                    size={18}
                    className="text-accent"
                  />
                )}
              </div>

              <p className="mt-3 text-sm
                font-semibold text-ink">
                {material.name}
              </p>

              {material.thicknessMm && (
                <p className="mt-1 text-xs text-muted">
                  {material.thicknessMm} mm thickness
                </p>
              )}

              {material.description && (
                <p className="mt-2 line-clamp-2
                  text-xs text-muted">

                  {material.description}
                </p>
              )}

              {material.is_default && (
                <p className="mt-2 text-[11px]
                  font-medium text-accent">
                  Recommended
                </p>
              )}
            </button>
          );
        })}
      </div>

      {materials.length === 0 && (
        <p className="text-sm text-danger">
          No materials are currently available.
        </p>
      )}

      {error && (
        <p className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}