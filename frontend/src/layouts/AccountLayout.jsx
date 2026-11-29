import {
  Outlet,
  Link,
} from "react-router-dom";

import {
  ChevronRight,
} from "lucide-react";

import AccountSidebar from
  "../components/account/AccountSidebar";

export default function AccountLayout() {
  return (
    <div className="page-container py-8">

      <div className="mb-6 flex
        items-center gap-2 text-sm text-muted">

        <Link
          to="/"
          className="hover:text-primary"
        >
          Home
        </Link>

        <ChevronRight size={14} />

        <span className="font-medium text-primary">
          My account
        </span>
      </div>

      <div className="grid grid-cols-1
        items-start gap-6
        lg:grid-cols-[240px_minmax(0,1fr)]">

        <div className="lg:sticky lg:top-32">
          <AccountSidebar />
        </div>

        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}