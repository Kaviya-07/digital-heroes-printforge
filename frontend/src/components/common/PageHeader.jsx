
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export default function PageHeader({
  title,
  description,
  breadcrumbs = [],
  action,
}) {
  return (
    <div className="mb-6 space-y-3">

      {breadcrumbs.length > 0 && (
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-muted"
        >
          {breadcrumbs.map((item, index) => (
            <div
              key={index}
              className="flex items-center gap-2"
            >
              {index > 0 && (
                <ChevronRight size={13} />
              )}

              {item.path ? (
                <Link
                  to={item.path}
                  className="hover:text-primary"
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current="page">
                  {item.label}
                </span>
              )}
            </div>
          ))}
        </nav>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            {title}
          </h1>

          {description && (
            <p className="mt-1 text-sm text-muted">
              {description}
            </p>
          )}
        </div>

        {action}

      </div>

    </div>
  );
}
