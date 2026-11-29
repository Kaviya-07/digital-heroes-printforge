import {
  Navigate,
  Outlet,
} from "react-router-dom";

import useAuthStore from "../stores/authStore";
import Loader from "../components/common/Loader";

export default function GuestRoute() {
  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const isInitializing = useAuthStore(
    (state) => state.isInitializing
  );

  if (isInitializing) {
    return <Loader fullPage />;
  }

  if (isAuthenticated && user) {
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