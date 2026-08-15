import api from "./api";


export async function loginUser(credentials) {
  const response = await api.post(
    "auth/login/",
    credentials
  );

  const {
    access,
    refresh,
    user,
  } = response.data;

  localStorage.setItem(
    "access_token",
    access
  );

  localStorage.setItem(
    "refresh_token",
    refresh
  );

  localStorage.setItem(
    "user",
    JSON.stringify(user)
  );

  return user;
}


export async function registerUser(data) {
  return api.post(
    "auth/register/",
    data
  );
}


export async function logoutUser() {
  const refresh =
    localStorage.getItem("refresh_token");

  try {
    if (refresh) {
      await api.post(
        "auth/logout/",
        {
          refresh,
        }
      );
    }
  } finally {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
  }
}


export function getStoredUser() {
  const user = localStorage.getItem("user");

  if (!user) {
    return null;
  }

  try {
    return JSON.parse(user);
  } catch {
    return null;
  }
}


export function isAuthenticated() {
  return Boolean(
    localStorage.getItem("access_token")
  );
}