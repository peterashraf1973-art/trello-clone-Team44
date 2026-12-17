import api from "./axios";

export const listWorkspaces = () => api.get("/workspaces").then((r) => r.data);
export const createWorkspace = (name) => api.post("/workspaces", { name }).then((r) => r.data);
export const getWorkspace = (id) => api.get(`/workspaces/${id}`).then((r) => r.data);
export const renameWorkspace = (id, name) =>
  api.patch(`/workspaces/${id}`, { name }).then((r) => r.data);
export const setViewSetting = (id, view) =>
  api.patch(`/workspaces/${id}/view`, { view }).then((r) => r.data);
export const requestInvite = (id, email) =>
  api.post(`/workspaces/${id}/invites`, { email }).then((r) => r.data);
export const listInvites = (id) => api.get(`/workspaces/${id}/invites`).then((r) => r.data);
export const decideInvite = (id, inviteId, decision) =>
  api.post(`/workspaces/${id}/invites/${inviteId}/${decision}`).then((r) => r.data);
export const setMemberRole = (id, userId, role) =>
  api.patch(`/workspaces/${id}/members/${userId}`, { role }).then((r) => r.data);
export const removeMember = (id, userId) =>
  api.delete(`/workspaces/${id}/members/${userId}`).then((r) => r.data);
export async function summarizeWorkspace(workspaceId) {
  const { data } = await api.post(`/workspaces/${workspaceId}/summarize`);
  return data;
}
export const listAssignableCards = (id) =>
  api.get(`/workspaces/${id}/assignable-cards`).then((r) => r.data);
export const setMemberCards = (id, userId, cardIds) =>
  api.put(`/workspaces/${id}/members/${userId}/cards`, { cardIds }).then((r) => r.data);
export const leaveWorkspace = (id, successorId) =>
  api.post(`/workspaces/${id}/leave`, { successorId }).then((r) => r.data);
export const getDeleteInfo = (id) => api.get(`/workspaces/${id}/delete-info`).then((r) => r.data);
export const deleteWorkspace = (id, password) =>
  api.delete(`/workspaces/${id}`, { data: { password } }).then((r) => r.data);