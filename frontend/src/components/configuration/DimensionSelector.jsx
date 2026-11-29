import { Ruler } from "lucide-react";
import Input from "../common/Input";

export default function DimensionSelector({
  dimensions,
  width,
  height,
  onChange,
  errors = {},
}) {
  const fixed =
    dimensions?.allow_custom_dimensions === false;

  const minWidth =
    dimensions?.min_width_mm || 1;

  const maxWidth =
    dimensions?.max_width_mm || 10000;

  const minHeight =
    dimensions?.min_height_mm || 1;

  const maxHeight =
    dimensions?.max_height_mm || 10000;

  return (
    <div className="space-y-4">

      <div className="flex items-center gap-2">
        <Ruler
          size={19}
          className="text-primary"
        />

        <h3 className="font-semibold text-ink">
          Product dimensions
        </h3>
      </div>

      <p className="text-xs text-muted">
        Enter the finished product size in millimetres.
        Bleed will be handled separately.
      </p>

      <div className="grid grid-cols-2 gap-3">

        <Input
          label="Width (mm)"
          type="number"
          min={minWidth}
          max={maxWidth}
          step="0.01"
          disabled={fixed}
          value={width}
          error={errors.widthMm}
          hint={`${minWidth}–${maxWidth} mm`}
          onChange={(event) =>
            onChange({
              widthMm: event.target.value,
            })
          }
        />

        <Input
          label="Height (mm)"
          type="number"
          min={minHeight}
          max={maxHeight}
          step="0.01"
          disabled={fixed}
          value={height}
          error={errors.heightMm}
          hint={`${minHeight}–${maxHeight} mm`}
          onChange={(event) =>
            onChange({
              heightMm: event.target.value,
            })
          }
        />
      </div>

      <div className="flex flex-wrap gap-2">

        <button
          type="button"
          onClick={() =>
            onChange({
              widthMm: Number(
                dimensions?.default_width_mm || 50
              ),

              heightMm: Number(
                dimensions?.default_height_mm || 50
              ),
            })
          }
          className="rounded-md border
            border-line px-3 py-2 text-xs
            text-muted hover:border-accent
            hover:text-accent"
        >
          Use default size
        </button>

        {!fixed && (
          <button
            type="button"
            onClick={() =>
              onChange({
                widthMm: height,
                heightMm: width,
              })
            }
            className="rounded-md border
              border-line px-3 py-2 text-xs
              text-muted hover:border-accent
              hover:text-accent"
          >
            Swap dimensions
          </button>
        )}
      </div>

      {fixed && (
        <p className="rounded-lg bg-background
          p-3 text-xs text-muted">

          This product uses fixed dimensions.
        </p>
      )}
    </div>
  );
}