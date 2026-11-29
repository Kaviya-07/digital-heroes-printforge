import { useRef } from "react";

import {
  Type,
  ImagePlus,
  Square,
  Circle,
  Minus,
  LayoutTemplate,
  UploadCloud,
  RotateCcw,
} from "lucide-react";

export default function EditorSidebar({
  editor,
  onTemplates,
  onUpload,
  onError,
}) {
  const fileRef = useRef(null);

  const tools = [
    {
      label: "Templates",
      icon: LayoutTemplate,
      action: onTemplates,
    },
    {
      label: "Text",
      icon: Type,
      action: editor.addText,
    },
    {
      label: "Image",
      icon: ImagePlus,
      action: () => fileRef.current?.click(),
    },
    {
      label: "Rectangle",
      icon: Square,
      action: () =>
        editor.addShape("rectangle"),
    },
    {
      label: "Circle",
      icon: Circle,
      action: () =>
        editor.addShape("circle"),
    },
    {
      label: "Line",
      icon: Minus,
      action: () =>
        editor.addShape("line"),
    },
    {
      label: "Upload",
      icon: UploadCloud,
      action: onUpload,
    },
    {
      label: "Clear",
      icon: RotateCcw,
      action: () => {
        if (
          window.confirm(
            "Clear all artwork objects?"
          )
        ) {
          editor.clearArtwork();
        }
      },
    },
  ];

  async function handleImage(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      await editor.addImage(file);
    } catch (error) {
      onError(error.message);
    } finally {
      event.target.value = "";
    }
  }

  return (
    <aside className="flex shrink-0
      gap-1 overflow-x-auto border-b
      border-line bg-white p-2
      lg:w-24 lg:flex-col
      lg:border-b-0 lg:border-r">

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={handleImage}
      />

      {tools.map((tool) => {
        const Icon = tool.icon;

        return (
          <button
            key={tool.label}
            type="button"
            disabled={!editor.ready}
            onClick={tool.action}
            className="flex min-w-16
              flex-col items-center gap-2
              rounded-lg px-2 py-3
              text-primary transition
              hover:bg-primary-light
              disabled:opacity-40"
          >
            <Icon size={22} />

            <span className="text-[11px]">
              {tool.label}
            </span>
          </button>
        );
      })}
    </aside>
  );
}