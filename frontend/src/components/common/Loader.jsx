
import { LoaderCircle } from "lucide-react";

export default function Loader({
  message = "Loading...",
  fullPage = false,
}) {
  return (
    <div
      role="status"
      className={`
        flex flex-col items-center
        justify-center gap-3
        ${fullPage ? "min-h-screen" : "min-h-48"}
      `}
    >
      <LoaderCircle
        size={32}
        className="animate-spin text-accent"
      />

      <p className="text-sm text-muted">
        {message}
      </p>
    </div>
  );
}
