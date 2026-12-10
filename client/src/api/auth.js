import api from "./axios";

export async function loginRequest(credentials) {
  const { data } = await api.post("/auth/login", credentials);
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data.user;
}

export async function updateProfileAndVisibility(payload) {
  const { data } = await api.patch("/auth/profile", payload);
  return data;
}

export async function changeAccountPassword(payload) {
  const { data } = await api.patch("/auth/change-password", payload);
  return data;
}