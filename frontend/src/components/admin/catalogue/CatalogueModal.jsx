import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function CatalogueModal({
  title,
  children,
  onClose,
  busy = false,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="catalogue-modal-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto
        max-h-[90dvh] w-[calc(100%-24px)]
        max-w-3xl overflow-y-auto
        rounded-xl border border-line
        bg-white p-0 shadow-xl
        backdrop:bg-black/40"
    >
      <div className="sticky top-0 z-10
        flex items-center justify-between
        gap-4 border-b border-line
        bg-white px-6 py-4">

        <h2
          id="catalogue-modal-title"
          className="text-lg font-semibold text-primary"
        >
          {title}
        </h2>

        <button
          type="button"
          aria-label="Close form"
          disabled={busy}
          onClick={onClose}
          className="rounded-lg p-2
            text-muted hover:bg-background
            disabled:opacity-50"
        >
          <X size={20} />
        </button>
      </div>

      <div className="p-6">
        {children}
      </div>
    </dialog>
  );
}