import {
  useEffect,
  useState,
} from "react";

import {
  X,
  Download,
} from "lucide-react";

import Button from "../common/Button";

export default function EditorPreview({
  editor,
  dimensions,
  onClose,
}) {
  const [preview, setPreview] =
    useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setPreview(editor.exportPreview());
    }, 100);

    return () => clearTimeout(timer);
  }, [editor]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Artwork preview"
      className="fixed inset-0 z-[100]
        flex items-center justify-center
        bg-black/50 p-4"
    >
      <div className="w-full max-w-xl
        rounded-2xl bg-white p-6 shadow-xl">

        <div className="flex items-center
          justify-between">

          <div>
            <h2 className="text-xl
              font-bold text-primary">

              Artwork preview
            </h2>

            <p className="mt-1 text-xs text-muted">
              {dimensions.widthMm} ×{" "}
              {dimensions.heightMm} mm
              · Including bleed
            </p>
          </div>

          <button
            type="button"
            aria-label="Close preview"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>

        <div className="my-6 flex
          min-h-64 items-center
          justify-center rounded-xl
          bg-background p-6">

          {preview && (
            <img
              src={preview}
              alt="Current artwork preview"
              className="max-h-[400px]
                max-w-full object-contain
                shadow-md"
            />
          )}
        </div>

        <p className="mb-5 text-xs
          leading-relaxed text-muted">

          This is a customer artwork preview,
          not the final production file.
          A formal digital proof will be provided
          during order processing where required.
        </p>

        <div className="flex flex-wrap
          justify-end gap-3">

          {preview && (
            <a
              href={preview}
              download="printforge-preview.png"
              className="inline-flex items-center
                gap-2 rounded-lg border
                border-line px-4 py-3
                text-sm text-primary"
            >
              <Download size={17} />
              Save preview
            </a>
          )}

          <Button onClick={onClose}>
            Continue editing
          </Button>
        </div>
      </div>
    </div>
  );
}