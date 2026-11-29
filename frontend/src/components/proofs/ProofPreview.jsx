import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ZoomIn,
  ZoomOut,
  Maximize,
  RotateCcw,
  RefreshCw,
  ImageIcon,
} from "lucide-react";

import Button from "../common/Button";
import Loader from "../common/Loader";

import {
  getProofPreview,
} from "../../services/proof.service";

export default function ProofPreview({ proof }) {
  const containerRef = useRef(null);

  const [url, setUrl] = useState("");
  const [zoom, setZoom] = useState(100);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!proof?.id) return;

    let active = true;

    async function loadPreview() {
      setLoading(true);
      setError("");
      setUrl("");
      setZoom(100);

      try {
        const result = await getProofPreview(
          proof.id
        );

        const previewUrl =
          typeof result === "string"
            ? result
            : result.signedUrl ||
              result.previewUrl ||
              result.url;

        const parsed = new URL(previewUrl);

        if (parsed.protocol !== "https:") {
          throw new Error("Invalid preview URL.");
        }

        if (active) {
          setUrl(parsed.href);
        }
      } catch (error) {
        if (active) {
          setError(
            error.response?.data?.message ||
            error.message ||
            "Unable to load proof."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPreview();

    return () => {
      active = false;
    };
  }, [proof?.id, revision]);

  async function openFullscreen() {
    try {
      await containerRef.current?.requestFullscreen();
    } catch {
      setError("Fullscreen is unavailable.");
    }
  }

  function reloadPreview() {
    setRevision((value) => value + 1);
  }

  return (
    <section
      ref={containerRef}
      className="overflow-hidden rounded-xl
        border border-line bg-white"
    >
      <div className="flex flex-wrap
        items-center justify-between gap-3
        border-b border-line p-4">

        <div>
          <h2 className="font-semibold text-primary">
            Digital artwork proof
          </h2>

          <p className="mt-1 text-xs text-muted">
            Version {proof.version_number}
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={reloadPreview}
        >
          <RefreshCw size={15} />
          Refresh
        </Button>
      </div>

      <div className="flex min-h-[350px]
        max-h-[65vh] items-start
        justify-center overflow-auto
        bg-background p-5">

        {loading ? (
          <Loader message="Loading artwork..." />
        ) : error ? (
          <div className="m-auto text-center">
            <ImageIcon
              size={40}
              className="mx-auto text-muted"
            />

            <p className="mt-3 text-sm text-danger">
              {error}
            </p>

            <Button
              className="mt-4"
              variant="outline"
              onClick={reloadPreview}
            >
              Reload preview
            </Button>
          </div>
        ) : (
          <img
            src={url}
            alt={`Artwork proof version ${proof.version_number}`}
            onError={() =>
              setError(
                "Preview unavailable. Refresh the preview."
              )
            }
            draggable={false}
            className="max-w-none rounded-md
              bg-white shadow-sm"
            style={{
              width: `${zoom}%`,
              height: "auto",
              flexShrink: 0,
            }}
          />
        )}
      </div>

      <div className="flex flex-wrap
        items-center justify-center gap-3
        border-t border-line p-3">

        <Button
          variant="ghost"
          size="sm"
          disabled={zoom <= 50}
          onClick={() =>
            setZoom((value) =>
              Math.max(50, value - 25)
            )
          }
          aria-label="Zoom out"
        >
          <ZoomOut size={19} />
        </Button>

        <span className="min-w-12
          text-center text-sm font-medium">

          {zoom}%
        </span>

        <Button
          variant="ghost"
          size="sm"
          disabled={zoom >= 300}
          onClick={() =>
            setZoom((value) =>
              Math.min(300, value + 25)
            )
          }
          aria-label="Zoom in"
        >
          <ZoomIn size={19} />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setZoom(100)}
          aria-label="Reset zoom"
        >
          <RotateCcw size={18} />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={openFullscreen}
          aria-label="Fullscreen"
        >
          <Maximize size={18} />
        </Button>
      </div>

      <p className="border-t border-line
        p-3 text-center text-xs text-muted">

        Digital preview for artwork approval.
        Screen colours may differ from printed colours.
      </p>
    </section>
  );
}