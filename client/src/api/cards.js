import api from "./axios";

export const getCards = (boardId) =>
  api.get("/cards", { params: { board: boardId } }).then((r) => r.data);
export const createCard = (data) => api.post("/cards", data).then((r) => r.data);
export const updateCard = (id, data) => api.put(`/cards/${id}`, data).then((r) => r.data);
export const deleteCard = (id) => api.delete(`/cards/${id}`).then((r) => r.data);
export const moveCard = (id, data) => api.put(`/cards/${id}/move`, data).then((r) => r.data);
export const getCard = (id) => api.get(`/cards/${id}`).then((r) => r.data);
export const markDone = (id) => api.post(`/cards/${id}/done`).then((r) => r.data);
export const undoDone = (id) => api.delete(`/cards/${id}/done`).then((r) => r.data);
export const getWorkspaceCards = workspace =>
  api.get("/cards", { params: { workspace } }).then(r => r.data);