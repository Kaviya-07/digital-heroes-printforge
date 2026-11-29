import { useState } from "react";

import {
  Minus,
  Plus,
  Maximize,
  Eye,
  EyeOff,
} from "lucide-react";

export default function EditorCanvas({
  editor,
  dimensions,
}) {
  const [showGuides, setShowGuides] =
    useState(true);

  const scale = editor.zoom / 100;

  return (
    <div className="flex min-w-0 flex-1
      flex-col bg-[#E4E9E5]">

      <div className="flex flex-wrap
        items-center justify-between
        gap-3 border-b border-line
        bg-white px-4 py-3">

        <p className="text-xs text-muted">
          {dimensions.widthMm} ×{" "}
          {dimensions.heightMm} mm
        </p>

        <button
          type="button"
          onClick={() =>
            setShowGuides(!showGuides)
          }
          className="flex items-center
            gap-2 text-xs text-primary"
        >
          {showGuides
            ? <Eye size={16} />
            : <EyeOff size={16} />}

          Print guides
        </button>
      </div>

      <div className="min-h-[440px]
        flex-1 overflow-auto p-8">

        <div
          className="mx-auto flex
            min-h-[380px] items-center
            justify-center"
          style={{
            minWidth:
              dimensions.totalWidth * scale,
          }}
        >
          <div
            className="relative shrink-0"
            style={{
              width:
                dimensions.totalWidth * scale,

              height:
                dimensions.totalHeight * scale,
            }}
          >
            <div
              className="absolute left-0 top-0
                origin-top-left bg-white shadow-lg"
              style={{
                width: dimensions.totalWidth,
                height: dimensions.totalHeight,
                transform: `scale(${scale})`,
              }}
            >
              <canvas ref={editor.elementRef} />

              {showGuides && (
                <svg
                  className="pointer-events-none
                    absolute inset-0 z-10"
                  width={dimensions.totalWidth}
                  height={dimensions.totalHeight}
                  aria-hidden="true"
                >
                  <rect
                    x="0.5"
                    y="0.5"
                    width={
                      dimensions.totalWidth - 1
                    }
                    height={
                      dimensions.totalHeight - 1
                    }
                    fill="none"
                    stroke="#C55C5C"
                    strokeDasharray="5 4"
                  />

                  <rect
                    x={dimensions.bleed}
                    y={dimensions.bleed}
                    width={dimensions.width}
                    height={dimensions.height}
                    fill="none"
                    stroke="#183B35"
                    strokeWidth="1"
                  />

                  {dimensions.width >
                    dimensions.safeMargin * 2 &&
                   dimensions.height >
                    dimensions.safeMargin * 2 && (
                    <rect
                      x={
                        dimensions.bleed +
                        dimensions.safeMargin
                      }
                      y={
                        dimensions.bleed +
                        dimensions.safeMargin
                      }
                      width={
                        dimensions.width -
                        dimensions.safeMargin * 2
                      }
                      height={
                        dimensions.height -
                        dimensions.safeMargin * 2
                      }
                      fill="none"
                      stroke="#168477"
                      strokeDasharray="5 4"
                    />
                  )}
                </svg>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center
        justify-center gap-4 border-t
        border-line bg-white p-3">

        <button
          type="button"
          aria-label="Zoom out"
          onClick={() =>
            editor.changeZoom(editor.zoom - 25)
          }
        >
          <Minus size={18} />
        </button>

        <input
          type="range"
          aria-label="Canvas zoom"
          min="25"
          max="300"
          step="25"
          value={editor.zoom}
          onChange={(event) =>
            editor.changeZoom(
              Number(event.target.value)
            )
          }
          className="w-24 accent-[#168477]"
        />

        <span className="w-12 text-center
          text-xs text-muted">

          {editor.zoom}%
        </span>

        <button
          type="button"
          aria-label="Zoom in"
          onClick={() =>
            editor.changeZoom(editor.zoom + 25)
          }
        >
          <Plus size={18} />
        </button>

        <button
          type="button"
          title="Reset zoom"
          onClick={() =>
            editor.changeZoom(100)
          }
        >
          <Maximize size={17} />
        </button>
      </div>
    </div>
  );
}