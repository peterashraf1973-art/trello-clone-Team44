import api from "./axios";

export const getCards = (listId) =>
  api.get("/cards", { params: { list: listId } }).then((r) => r.data);
export const createCard = (data) => api.post("/cards", data).then((r) => r.data);
export const updateCard = (id, data) => api.put(`/cards/${id}`, data).then((r) => r.data);
export const deleteCard = (id) => api.delete(`/cards/${id}`).then((r) => r.data);
export const moveCard = (id, data) => api.put(`/cards/${id}/move`, data).then((r) => r.data);