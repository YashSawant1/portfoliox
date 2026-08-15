import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL
  || "http://127.0.0.1:8000/api/";

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest?._retry
    ) {
      originalRequest._retry = true;

      const refreshToken =
        localStorage.getItem("refresh_token");

      if (!refreshToken) {
        clearAuth();
        return Promise.reject(error);
      }

      try {
        const response = await axios.post(
          `${API_BASE_URL}auth/token/refresh/`,
          {
            refresh: refreshToken,
          }
        );

        const accessToken = response.data.access;

        localStorage.setItem(
          "access_token",
          accessToken
        );

        if (response.data.refresh) {
          localStorage.setItem(
            "refresh_token",
            response.data.refresh
          );
        }

        originalRequest.headers.Authorization =
          `Bearer ${accessToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        clearAuth();

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

function clearAuth() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user");

  if (
    window.location.pathname !== "/login" &&
    window.location.pathname !== "/register"
  ) {
    window.location.href = "/login";
  }
}

export default api;