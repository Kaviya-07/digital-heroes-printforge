import {
  PenTool,
  LayoutTemplate,
  UploadCloud,
  CheckCircle2,
} from "lucide-react";

export default function DesignMethodSelector({
  product,
  value,
  onChange,
}) {
  const methods = [
    {
      id: "editor",
      title: "Create your design",
      description:
        "Add text, colours, logos and images using our online editor.",
      icon: PenTool,
      available:
        product.supports_custom_design,
    },
    {
      id: "template",
      title: "Use a template",
      description:
        "Choose an existing template and personalise it.",
      icon: LayoutTemplate,
      available:
        product.supports_custom_design,
    },
    {
      id: "upload",
      title: "Upload your artwork",
      description:
        "Upload your existing PDF, SVG, AI or PNG artwork.",
      icon: UploadCloud,
      available:
        product.supports_artwork_upload,
    },
  ].filter((item) => item.available);

  return (
    <div className="space-y-4">

      <div>
        <h3 className="font-semibold text-ink">
          Choose your design method
        </h3>

        <p className="mt-1 text-xs text-muted">
          Select how you want to personalise your product.
        </p>
      </div>

      {methods.map((method) => {
        const Icon = method.icon;

        const selected =
          value === method.id;

        return (
          <button
            key={method.id}
            type="button"
            aria-pressed={selected}
            onClick={() =>
              onChange(method.id)
            }
            className={`flex w-full items-start
              gap-3 rounded-xl border p-4
              text-left transition ${
                selected
                  ? "border-accent bg-accent-light ring-1 ring-accent"
                  : "border-line bg-white hover:border-accent"
              }`}
          >
            <div className="flex h-11 w-11
              shrink-0 items-center
              justify-center rounded-lg
              bg-primary-light text-primary">

              <Icon size={21} />
            </div>

            <div className="flex-1">
              <p className="text-sm
                font-semibold text-ink">

                {method.title}
              </p>

              <p className="mt-1 text-xs
                leading-relaxed text-muted">

                {method.description}
              </p>
            </div>

            {selected && (
              <CheckCircle2
                size={19}
                className="shrink-0 text-accent"
              />
            )}
          </button>
        );
      })}

      {!methods.length && (
        <p className="text-sm text-danger">
          No artwork methods are available
          for this product.
        </p>
      )}
    </div>
  );
}