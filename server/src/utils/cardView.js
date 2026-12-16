export const READY_LABEL = { name: "Ready for review", color: "#1f845a", builtin: true };

export function isAssignee(card, userId) {
  return (card.assignees || []).some((a) => String(a._id || a) === String(userId));
}

export function canOpenCard(workspace, card, userId) {
  return workspace.isAdmin(userId) || isAssignee(card, userId);
}

const nameOf = (u) => u?.profile?.publicName || u?.name || "Unknown";

export function cardForViewer(card, workspace, userId) {
  const full = card.toObject ? card.toObject() : { ...card };
  const assignees = (full.assignees || []).map((a) => ({ _id: a._id, name: nameOf(a) }));
  const canOpen = canOpenCard(workspace, card, userId);

  const summary = {
    _id: full._id,
    board: full.board,
    workspace: full.workspace,
    position: full.position,
    title: full.title,
    labels: full.labels,
    dueDate: full.dueDate,
    assignees,
    canOpen,
  };
  if (!canOpen) return summary;
  return {
    ...summary,
    description: full.description,
    creator: full.creator,
    readyForReview: full.readyForReview?.by ? full.readyForReview : null,
    createdAt: full.createdAt,
    updatedAt: full.updatedAt,
  };
}

export const ASSIGNEE_FIELDS = "name profile.publicName";