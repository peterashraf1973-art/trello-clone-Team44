import { useEffect, useState } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import Board from "./Board";
import AddBoardForm from "./AddBoardForm";
import DeleteBoardDialog from "./DeleteBoardDialog";
import { createBoard, renameBoard, reorderBoard, deleteBoard } from "../../api/boards";
import { getCards, createCard, updateCard, deleteCard, moveCard, markDone, undoDone } from "../../api/cards";

const byPosition = (a, b) => a.position - b.position;

// The position a dropped item gets: between its new neighbours.
// `others` is the destination list WITHOUT the item being moved, sorted by position.
function positionAt(others, index) {
  const before = others[index - 1];
  const after = others[index];
  if (!before && !after) return 1000;
  if (!before) return after.position / 2;
  if (!after) return before.position + 1000;
  return (before.position + after.position) / 2;
}

export default function BoardCanvas({ workspaceId, boards: initialBoards, isAdmin }) {
  const [boards, setBoards] = useState(initialBoards || []);
  const [cards, setCards] = useState({}); // board id -> cards of that board
  const [loadErrors, setLoadErrors] = useState({}); // board id -> true
  const [loaded, setLoaded] = useState({}); // board id -> true
  const [deleting, setDeleting] = useState(null);
  const [dragError, setDragError] = useState("");

  const sorted = [...boards].sort(byPosition);

  const loadBoardCards = async (boardId) => {
    try {
      const data = await getCards(boardId);
      setCards((prev) => ({ ...prev, [boardId]: data }));
      setLoadErrors((prev) => ({ ...prev, [boardId]: false }));
    } catch {
      setLoadErrors((prev) => ({ ...prev, [boardId]: true }));
    } finally {
      setLoaded((prev) => ({ ...prev, [boardId]: true }));
    }
  };

  useEffect(() => {
    (initialBoards || []).forEach((b) => loadBoardCards(b._id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- boards ----------
  const handleAddBoard = async (title) => {
    const board = await createBoard(workspaceId, title);
    setBoards((prev) => [...prev, board]);
    setCards((prev) => ({ ...prev, [board._id]: [] }));
    setLoaded((prev) => ({ ...prev, [board._id]: true }));
  };

  const handleRename = async (id, title) => {
    const updated = await renameBoard(id, title);
    setBoards((prev) => prev.map((b) => (b._id === id ? updated : b)));
  };

  const handleDeleteBoard = async (moveTo) => {
    await deleteBoard(deleting._id, moveTo);
    setBoards((prev) => prev.filter((b) => b._id !== deleting._id));
    if (moveTo) await loadBoardCards(moveTo);
    setDeleting(null);
  };

  // ---------- cards ----------
  const putCard = (updated) =>
    setCards((prev) => ({
      ...prev,
      [updated.board]: (prev[updated.board] || []).map((c) => (c._id === updated._id ? updated : c)),
    }));

  const handleAddCard = async (boardId, title) => {
    const card = await createCard({ title, board: boardId });
    setCards((prev) => ({ ...prev, [boardId]: [...(prev[boardId] || []), card] }));
  };

  const handleUpdateCard = async (id, data) => putCard(await updateCard(id, data));

  const handleDone = async (id, undo) => putCard(await (undo ? undoDone(id) : markDone(id)));

  const handleDeleteCard = async (boardId, id) => {
    await deleteCard(id);
    setCards((prev) => ({ ...prev, [boardId]: prev[boardId].filter((c) => c._id !== id) }));
  };

    // Moves a board one place left or right (the arrow buttons on the board header).
  const moveBoard = (id, step) => {
    const index = sorted.findIndex((b) => b._id === id);
    const target = index + step;
    if (index < 0 || target < 0 || target >= sorted.length) return;
    const others = sorted.filter((b) => b._id !== id);
    const position = positionAt(others, target);
    const before = boards;
    setDragError("");
    setBoards((prev) => prev.map((b) => (b._id === id ? { ...b, position } : b)));
    reorderBoard(id, position).catch(() => {
      setBoards(before);
      setDragError("Could not move the board. Try again.");
    });
  };

  // ---------- drag and drop ----------
  const onDragEnd = (result) => {
    const { source, destination, type, draggableId } = result;
    if (!destination || !isAdmin) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;
    setDragError("");

    if (type === "BOARD") {
      const others = sorted.filter((b) => b._id !== draggableId);
      const position = positionAt(others, destination.index);
      const before = boards;
      setBoards((prev) => prev.map((b) => (b._id === draggableId ? { ...b, position } : b)));
      reorderBoard(draggableId, position).catch(() => {
        setBoards(before);
        setDragError("Could not move the board. Try again.");
      });
      return;
    }

    // a card
    const from = source.droppableId;
    const to = destination.droppableId;
    const moving = cards[from]?.find((c) => c._id === draggableId);
    if (!moving) return;
    const others = (cards[to] || []).filter((c) => c._id !== draggableId);
    const position = positionAt(others, destination.index);
    const before = cards;

    setCards((prev) => ({
      ...prev,
      [from]: prev[from].filter((c) => c._id !== draggableId),
      [to]: [...others, { ...moving, board: to, position }].sort(byPosition),
    }));

    moveCard(draggableId, { board: to, position })
      .then(putCard)
      .catch(() => {
        setCards(before);
        setDragError("Could not move the card. Try again.");
      });
  };

  return (
    <>
      {sorted.length === 0 && !isAdmin && (
        <p className="px-6 text-[#44546f]">No boards yet.</p>
      )}
      {dragError && <p role="alert" className="px-6 text-sm text-red-600">{dragError}</p>}

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="boards" type="BOARD" direction="horizontal">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 px-6 pb-6 items-start"
            >
              {sorted.map((b, index) => (
                <Draggable key={b._id} draggableId={b._id} index={index} isDragDisabled>
                  {(drag) => (
                    <div ref={drag.innerRef} {...drag.draggableProps} className="min-w-0">
                      <Board
                        board={b}
                        cards={cards[b._id] || []}
                        loading={!loaded[b._id]}
                        loadError={loadErrors[b._id]}
                        isAdmin={isAdmin}
                        onMoveLeft={index > 0 ? () => moveBoard(b._id, -1) : null}
                        onMoveRight={index < sorted.length - 1 ? () => moveBoard(b._id, 1) : null}
                        onRename={handleRename}
                        onDelete={setDeleting}
                        onAddCard={handleAddCard}
                        onUpdateCard={handleUpdateCard}
                        onDone={handleDone}
                        onDeleteCard={handleDeleteCard}
                      />
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
              {isAdmin && <AddBoardForm onAdd={handleAddBoard} />}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {deleting && (
        <DeleteBoardDialog
          board={deleting}
          otherBoards={sorted.filter((b) => b._id !== deleting._id)}
          onClose={() => setDeleting(null)}
          onConfirm={handleDeleteBoard}
        />
      )}
    </>
  );
}