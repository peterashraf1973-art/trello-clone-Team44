import { useState } from "react";
import Board from "./Board";
import AddBoardForm from "./AddBoardForm";
import DeleteBoardDialog from "./DeleteBoardDialog";
import { createBoard, renameBoard, deleteBoard } from "../../api/boards";

export default function BoardCanvas({ workspaceId, boards: initialBoards, isAdmin }) {
  const [boards, setBoards] = useState(initialBoards || []);
  const [deleting, setDeleting] = useState(null);
  const [version, setVersion] = useState(0);

  const sorted = [...boards].sort((a, b) => a.position - b.position);

  const handleAdd = async (title) => {
    const board = await createBoard(workspaceId, title);
    setBoards((prev) => [...prev, board]);
  };

  const handleRename = async (id, title) => {
    const updated = await renameBoard(id, title);
    setBoards((prev) => prev.map((b) => (b._id === id ? updated : b)));
  };

  const handleDelete = async (moveTo) => {
    await deleteBoard(deleting._id, moveTo);
    setBoards((prev) => prev.filter((b) => b._id !== deleting._id));
    if (moveTo) setVersion((v) => v + 1);
    setDeleting(null);
  };

  return (
    <>
      {sorted.length === 0 && !isAdmin && (
        <p className="px-6 text-[#44546f]">No boards yet.</p>
      )}

      <div className="flex gap-3 px-6 pb-6 overflow-x-auto items-start">
        {sorted.map((b) => (
          <Board
            key={`${b._id}-${version}`}
            board={b}
            isAdmin={isAdmin}
            onRename={handleRename}
            onDelete={setDeleting}
          />
        ))}
        {isAdmin && <AddBoardForm onAdd={handleAdd} />}
      </div>

      {deleting && (
        <DeleteBoardDialog
          board={deleting}
          otherBoards={sorted.filter((b) => b._id !== deleting._id)}
          onClose={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}