import { Link, useNavigate } from "react-router-dom";
import { UserRound, LogOut, ShieldCheck } from "lucide-react";

import useAuthStore from "../../stores/authStore";

export default function AuthActions({
  showName = false,
}) {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const logout = useAuthStore((state) => state.logout);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  if (!isAuthenticated || !user) {
    return (
      <Link
        to="/login"
        className="flex items-center gap-2
          text-sm text-ink hover:text-accent"
        aria-label="Sign in"
      >
        <UserRound size={20} />
        {showName && <span>Sign in</span>}
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        to={
          user.role === "admin"
            ? "/admin"
            : "/account"
        }
        className="flex items-center gap-2
          text-sm text-ink hover:text-accent"
      >
        {user.role === "admin" ? (
          <ShieldCheck size={20} />
        ) : (
          <UserRound size={20} />
        )}

        {showName && (
          <span className="max-w-32 truncate">
            {user.fullName || user.email}
          </span>
        )}
      </Link>

      <button
        type="button"
        onClick={handleLogout}
        title="Sign out"
        aria-label="Sign out"
        className="rounded-lg p-2 text-muted
          hover:bg-background hover:text-danger"
      >
        <LogOut size={18} />
      </button>
    </div>
  );
}