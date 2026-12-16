import api from "./axios";

export const listConversations = () => api.get("/conversations").then((r) => r.data);
export const openConversation = (userId) => api.post("/conversations", { userId }).then((r) => r.data);
export const getConversation = (id) => api.get(`/conversations/${id}`).then((r) => r.data);
export const sendMessage = (id, text) =>
  api.post(`/conversations/${id}/messages`, { text }).then((r) => r.data);
export const deleteConversation = (id) => api.delete(`/conversations/${id}`).then((r) => r.data);