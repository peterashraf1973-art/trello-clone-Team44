import api from "./axios";

export const listWorkspaces = () => api.get("/workspaces").then((r) => r.data);
export const createWorkspace = (name) => api.post("/workspaces", { name }).then((r) => r.data);
export const getWorkspace = (id) => api.get(`/workspaces/${id}`).then((r) => r.data);
export const renameWorkspace = (id, name) =>
  api.patch(`/workspaces/${id}`, { name }).then((r) => r.data);
export const setViewSetting = (id, view) =>
  api.patch(`/workspaces/${id}/view`, { view }).then((r) => r.data);