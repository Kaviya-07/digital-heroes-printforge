import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import useAuthStore from "../stores/authStore";
import Loader from "../components/common/Loader";

export default function RequireAuth({
  allowedRoles = [],
}) {
  const location = useLocation();

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const isInitializing = useAuthStore(
    (state) => state.isInitializing
  );

  if (isInitializing) {
    return (
      <Loader
        fullPage
        message="Checking your session..."
      />
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname + location.search,
        }}
      />
    );
  }

  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role)
  ) {
    return (
      <Navigate
        to={
          user.role === "admin"
            ? "/admin"
            : "/account"
        }
        replace
      />
    );
  }

  return <Outlet />;
}