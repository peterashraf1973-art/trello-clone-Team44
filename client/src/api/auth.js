import api from "./axios";

export async function loginRequest(credentials) {
  const { data } = await api.post("/auth/login", credentials);
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data.user;
}

export async function getUserProfile(userId) {
  const { data } = await api.get(`/auth/users/${userId}`);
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

export async function registerRequest(details) {
  const { data } = await api.post("/auth/register", details);
  return data;
}

export async function verifyEmailRequest(token) {
  const { data } = await api.post("/auth/verify-email", { token });
  return data;
}

export async function resendVerificationRequest() {
  const { data } = await api.post("/auth/resend-verification");
  return data;
}

export async function forgotPasswordRequest(email) {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data;
}

export async function resetPasswordRequest(token, newPassword) {
  const { data } = await api.post("/auth/reset-password", { token, newPassword });
  return data;
}

export async function getGoogleClientId() {
  const { data } = await api.get("/auth/google/client-id");
  return data.clientId;
}

export async function googleLoginRequest(credential, remember) {
  const { data } = await api.post("/auth/google", { credential, remember });
  return data;
}