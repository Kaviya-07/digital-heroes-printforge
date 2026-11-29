import { useEffect } from "react";

import AppRoutes from "./routes/AppRoutes";
import useAuthStore from "./stores/authStore";
import Loader from "./components/common/Loader";

export default function App() {
  const initialize = useAuthStore(
    (state) => state.initialize
  );

  const isInitializing = useAuthStore(
    (state) => state.isInitializing
  );

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (isInitializing) {
    return (
      <Loader
        fullPage
        message="Loading PrintForge..."
      />
    );
  }

  return <AppRoutes />;
}