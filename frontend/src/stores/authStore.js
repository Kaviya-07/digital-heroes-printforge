import { create } from "zustand";

import {
  loginUser,
  registerUser,
  refreshSession,
  getCurrentUser,
  logoutUser,
  getAuthError,
} from "../services/auth.service";

const TOKEN_KEY = "printforge_refresh_token";

let refreshPromise = null;
let initializePromise = null;
let sessionVersion = 0;

function readRefreshToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

function saveRefreshToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
}

function removeRefreshToken() {
  sessionStorage.removeItem(TOKEN_KEY);
}

function normalizeSession(data) {
  const session = data?.session || data;

  return {
    accessToken:
      session?.accessToken || session?.access_token,

    refreshToken:
      session?.refreshToken || session?.refresh_token,
  };
}

function normalizeUser(data) {
  const user = data?.user || data;
  const profile = data?.profile || user?.profile;

  return {
    ...user,
    profile,
    role: profile?.role || user?.role,
    fullName:
      profile?.full_name ||
      user?.fullName ||
      user?.full_name ||
      user?.email,
  };
}

const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitializing: true,
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  clearSession: () => {
    sessionVersion += 1;
    refreshPromise = null;
    removeRefreshToken();

    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isInitializing: false,
      isLoading: false,
      error: null,
    });
  },

  applySession: async (data, version) => {
    const session = normalizeSession(data);

    if (!session.accessToken || !session.refreshToken) {
      throw new Error("Invalid authentication session");
    }

    const currentUser = await getCurrentUser(
      session.accessToken
    );

    if (version !== sessionVersion) {
      throw new Error("Authentication session changed");
    }

    const user = normalizeUser(currentUser);

    if (!["customer", "admin"].includes(user.role)) {
      throw new Error("Invalid user role");
    }

    saveRefreshToken(session.refreshToken);

    set({
      user,
      accessToken: session.accessToken,
      isAuthenticated: true,
      error: null,
    });

    return user;
  },

  initialize: () => {
    if (initializePromise) {
      return initializePromise;
    }

    initializePromise = (async () => {
      try {
        if (readRefreshToken()) {
          await get().refreshAccessToken();
        }
      } catch {
        get().clearSession();
      } finally {
        set({ isInitializing: false });
      }
    })();

    return initializePromise;
  },

  login: async (credentials) => {
    get().clearSession();

    const version = sessionVersion;

    set({ isLoading: true, error: null });

    try {
      const data = await loginUser(credentials);

      const user = await get().applySession(
        data,
        version
      );

      return {
        success: true,
        user,
      };
    } catch (error) {
      if (version === sessionVersion) {
        get().clearSession();
        set({ error: getAuthError(error) });
      }

      return {
        success: false,
        message: getAuthError(error),
      };
    } finally {
      if (version === sessionVersion) {
        set({ isLoading: false });
      }
    }
  },

  register: async (userData) => {
    get().clearSession();

    const version = sessionVersion;

    set({ isLoading: true, error: null });

    try {
      const data = await registerUser(userData);

      const session = normalizeSession(data);

      if (!session.accessToken) {
        return {
          success: true,
          requiresVerification: true,
        };
      }

      const user = await get().applySession(
        data,
        version
      );

      return {
        success: true,
        requiresVerification: false,
        user,
      };
    } catch (error) {
      if (version === sessionVersion) {
        get().clearSession();
        set({ error: getAuthError(error) });
      }

      return {
        success: false,
        message: getAuthError(error),
      };
    } finally {
      if (version === sessionVersion) {
        set({ isLoading: false });
      }
    }
  },

  refreshAccessToken: () => {
    if (refreshPromise) {
      return refreshPromise;
    }

    const refreshToken = readRefreshToken();

    if (!refreshToken) {
      return Promise.reject(
        new Error("No active session")
      );
    }

    const version = sessionVersion;

    const pending = (async () => {
      try {
        const data = await refreshSession(refreshToken);

        await get().applySession(data, version);

        return get().accessToken;
      } catch (error) {
        if (version === sessionVersion) {
          get().clearSession();
        }

        throw error;
      }
    })();

    refreshPromise = pending;

    const cleanup = () => {
      if (refreshPromise === pending) {
        refreshPromise = null;
      }
    };

    pending.then(cleanup, cleanup);

    return pending;
  },

  logout: async () => {
    const accessToken = get().accessToken;

    get().clearSession();

    try {
      if (accessToken) {
        await logoutUser(accessToken);
      }
    } catch (error) {
      console.warn(
        "Server logout could not be confirmed:",
        error.message
      );
    }
  },
}));

export default useAuthStore;