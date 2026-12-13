import api from "./axios";

export const createBoard = (workspace, title) =>
  api.post("/boards", { workspace, title }).then((r) => r.data);
export const renameBoard = (id, title) =>
  api.put(`/boards/${id}`, { title }).then((r) => r.data);
export const reorderBoard = (id, position) =>
  api.put(`/boards/${id}/position`, { position }).then((r) => r.data);
export const deleteBoard = (id, moveTo) =>
  api.delete(`/boards/${id}`, { params: moveTo ? { moveTo } : {} }).then((r) => r.data);