import axios from "axios";

const authApi = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function loginUser(credentials) {
  const response = await authApi.post(
    "/auth/login",
    credentials
  );

  return response.data.data;
}

export async function registerUser(userData) {
  const response = await authApi.post(
    "/auth/register",
    userData
  );

  return response.data.data;
}

export async function refreshSession(refreshToken) {
  const response = await authApi.post(
    "/auth/refresh",
    { refreshToken }
  );

  return response.data.data;
}

export async function getCurrentUser(accessToken) {
  const response = await authApi.get("/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data.data;
}

export async function logoutUser(accessToken) {
  const response = await authApi.post(
    "/auth/logout",
    {},
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  return response.data.data;
}

export function getAuthError(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    "Something went wrong. Please try again."
  );
}