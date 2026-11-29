import {
  Undo2,
  Redo2,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

import {
  FONTS,
} from "../../utils/artworkUtils";

function ToolButton({
  icon: Icon,
  title,
  onClick,
  disabled,
  active,
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-9 w-9 items-center
        justify-center rounded-md transition
        disabled:opacity-30 ${
          active
            ? "bg-primary-light text-primary"
            : "text-muted hover:bg-background"
        }`}
    >
      <Icon size={18} />
    </button>
  );
}

export default function EditorToolbar({
  editor,
}) {
  const selected = editor.selected;

  const isText =
    selected?.type
      ?.toLowerCase()
      .includes("text");

  return (
    <div className="flex flex-wrap
      items-center gap-2 border-b
      border-line bg-white px-4 py-3">

      <ToolButton
        icon={Undo2}
        title="Undo"
        disabled={!editor.canUndo}
        onClick={editor.undo}
      />

      <ToolButton
        icon={Redo2}
        title="Redo"
        disabled={!editor.canRedo}
        onClick={editor.redo}
      />

      <div className="mx-1 h-7
        w-px bg-line" />

      <select
        aria-label="Font family"
        disabled={!isText}
        value={selected?.fontFamily || "Arial"}
        onChange={(event) =>
          editor.updateSelected({
            fontFamily: event.target.value,
          })
        }
        className="h-9 rounded-md
          border border-line px-2 text-sm
          disabled:opacity-40"
      >
        {FONTS.map((font) => (
          <option key={font}>
            {font}
          </option>
        ))}
      </select>

      <input
        type="number"
        aria-label="Font size in pixels"
        min="6"
        max="500"
        disabled={!isText}
        value={Math.round(
          selected?.fontSize || 24
        )}
        onChange={(event) =>
          editor.updateSelected({
            fontSize: Math.max(
              6,
              Math.min(
                500,
                Number(event.target.value)
              )
            ),
          })
        }
        className="h-9 w-16 rounded-md
          border border-line px-2 text-sm
          disabled:opacity-40"
      />

      <ToolButton
        icon={Bold}
        title="Bold"
        disabled={!isText}
        active={selected?.fontWeight === "bold"}
        onClick={() =>
          editor.updateSelected({
            fontWeight:
              selected.fontWeight === "bold"
                ? "normal"
                : "bold",
          })
        }
      />

      <ToolButton
        icon={Italic}
        title="Italic"
        disabled={!isText}
        active={selected?.fontStyle === "italic"}
        onClick={() =>
          editor.updateSelected({
            fontStyle:
              selected.fontStyle === "italic"
                ? "normal"
                : "italic",
          })
        }
      />

      {[
        [AlignLeft, "left"],
        [AlignCenter, "center"],
        [AlignRight, "right"],
      ].map(([Icon, alignment]) => (
        <ToolButton
          key={alignment}
          icon={Icon}
          title={`Align ${alignment}`}
          disabled={!isText}
          active={
            selected?.textAlign === alignment
          }
          onClick={() =>
            editor.updateSelected({
              textAlign: alignment,
            })
          }
        />
      ))}

      <input
        type="color"
        title="Object colour"
        aria-label="Object colour"
        disabled={!selected}
        value={
          /^#[0-9a-f]{6}$/i.test(
            selected?.fill || ""
          )
            ? selected.fill
            : "#183B35"
        }
        onChange={(event) =>
          editor.updateSelected({
            fill: event.target.value,
          })
        }
        className="h-9 w-10 cursor-pointer
          rounded border border-line
          disabled:opacity-40"
      />

      <div className="flex-1" />

      <ToolButton
        icon={ArrowUp}
        title="Bring forward"
        disabled={!selected}
        onClick={() =>
          editor.moveLayer("forward")
        }
      />

      <ToolButton
        icon={ArrowDown}
        title="Send backward"
        disabled={!selected}
        onClick={() =>
          editor.moveLayer("backward")
        }
      />

      <ToolButton
        icon={Copy}
        title="Duplicate"
        disabled={!selected}
        onClick={editor.duplicateSelected}
      />

      <ToolButton
        icon={Trash2}
        title="Delete"
        disabled={!selected}
        onClick={editor.deleteSelected}
      />
    </div>
  );
}