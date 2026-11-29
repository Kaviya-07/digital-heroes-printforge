
import { Inbox } from "lucide-react";
import Button from "./Button";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "No records found",
  description = "There is nothing to display yet.",
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center py-12 px-4 text-center">

      <div className="mb-4 rounded-full bg-primary-light p-4">
        <Icon
          size={32}
          className="text-primary"
        />
      </div>

      <h3 className="text-lg font-semibold">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-sm text-muted">
        {description}
      </p>

      {actionLabel && onAction && (
        <Button
          className="mt-5"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}

    </div>
  );
}
