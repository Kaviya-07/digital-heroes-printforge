import {
  Layers,
  Type,
  Image,
  Shapes,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

export default function EditorProperties({
  editor,
  product,
  dimensions,
}) {
  return (
    <aside className="w-full shrink-0
      space-y-5 border-t border-line
      bg-white p-4 lg:w-64
      lg:border-l lg:border-t-0">

      <section>
        <h3 className="font-semibold
          text-primary">

          Artwork properties
        </h3>

        <div className="mt-4 space-y-3
          text-xs">

          {[
            [
              "Width",
              `${dimensions.widthMm} mm`,
            ],
            [
              "Height",
              `${dimensions.heightMm} mm`,
            ],
            [
              "Bleed",
              `${product.bleed_mm ?? 3} mm`,
            ],
            [
              "Safe margin",
              `${product.safe_margin_mm ?? 3} mm`,
            ],
            [
              "Print resolution",
              `${product.print_dpi || 300} DPI`,
            ],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between"
            >
              <span className="text-muted">
                {label}
              </span>

              <span className="font-medium">
                {value}
              </span>
            </div>
          ))}

          <div className="flex items-center
            justify-between">

            <span className="text-muted">
              Background
            </span>

            <input
              type="color"
              aria-label="Background colour"
              value={editor.background}
              onChange={(event) =>
                editor.changeBackground(
                  event.target.value
                )
              }
              className="h-8 w-10
                rounded border border-line"
            />
          </div>
        </div>
      </section>

      {editor.selected && (
        <section className="border-t
          border-line pt-5">

          <h3 className="font-semibold
            text-primary">

            Selected object
          </h3>

          <p className="mt-2 text-xs text-muted">
            {editor.selected.name}
          </p>

          <label className="mt-4 block
            text-xs text-muted">

            Rotation (degrees)
          </label>

          <input
            type="number"
            min="0"
            max="360"
            value={Math.round(
              editor.selected.angle
            )}
            onChange={(event) =>
              editor.updateSelected({
                angle: Number(event.target.value),
              })
            }
            className="mt-2 w-full rounded-md
              border border-line p-2 text-sm"
          />

          <div className="mt-4 flex
            justify-between text-xs text-muted">

            <span>Opacity</span>

            <span>
              {Math.round(
                editor.selected.opacity * 100
              )}%
            </span>
          </div>

          <input
            type="range"
            min="10"
            max="100"
            value={
              editor.selected.opacity * 100
            }
            onChange={(event) =>
              editor.updateSelected({
                opacity:
                  Number(event.target.value) / 100,
              })
            }
            className="mt-2 w-full
              accent-[#168477]"
          />
        </section>
      )}

      <section className="border-t
        border-line pt-5">

        <div className="flex items-center
          justify-between">

          <h3 className="flex items-center
            gap-2 font-semibold text-primary">

            <Layers size={18} />
            Layers
          </h3>

          <span className="text-xs text-muted">
            {editor.layers.length}
          </span>
        </div>

        <div className="mt-3 max-h-64
          space-y-2 overflow-y-auto">

          {!editor.layers.length && (
            <p className="py-3 text-xs text-muted">
              No artwork objects yet.
            </p>
          )}

          {editor.layers.map((layer) => {
            const type =
              layer.type.toLowerCase();

            const Icon = type.includes("text")
              ? Type
              : type === "image"
              ? Image
              : Shapes;

            return (
              <button
                key={layer.id}
                type="button"
                onClick={() =>
                  editor.selectLayer(layer.id)
                }
                className={`flex w-full
                  items-center gap-2 rounded-md
                  border p-3 text-left text-xs ${
                    editor.selected?.id === layer.id
                      ? "border-accent bg-accent-light"
                      : "border-line bg-white"
                  }`}
              >
                <Icon
                  size={16}
                  className="shrink-0 text-primary"
                />

                <span className="truncate">
                  {layer.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="border-t
        border-line pt-5">

        <h3 className="font-semibold
          text-primary">

          Artwork validation
        </h3>

        {editor.validation.isValid &&
          !editor.validation.warnings.length && (
          <div className="mt-3 flex
            items-center gap-2 rounded-md
            bg-accent-light p-3
            text-xs text-accent">

            <CheckCircle2 size={17} />
            Basic checks passed
          </div>
        )}

        {editor.validation.errors.map(
          (error, index) => (
            <div
              key={`error-${index}`}
              className="mt-2 rounded-md
                bg-red-50 p-3 text-xs
                text-danger"
            >
              {error}
            </div>
          )
        )}

        {editor.validation.warnings.map(
          (warning, index) => (
            <div
              key={`warning-${index}`}
              className="mt-2 flex
                items-start gap-2 rounded-md
                bg-amber-50 p-3 text-xs
                text-amber-800"
            >
              <AlertTriangle
                size={16}
                className="shrink-0"
              />

              {warning}
            </div>
          )
        )}
      </section>
    </aside>
  );
}
