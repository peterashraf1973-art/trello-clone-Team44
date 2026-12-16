import { useEffect, useState } from "react";
import Card from "./Card";
import AddCardForm from "./AddCardForm";
import CardModal from "../card/CardModal";
import BoardHeader from "./BoardHeader";
import { getCards, createCard, updateCard, deleteCard, markDone, undoDone } from "../../api/cards";
export default function Board({ board, isAdmin, onRename, onDelete }) {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    let ignore = false;
    getCards(board._id)
      .then((data) => {
        if (ignore) return;
        setCards(data);
        setLoadError("");
      })
      .catch(() => !ignore && setLoadError("Could not load cards"))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [board._id]);

  const handleAdd = async (title) => {
    const card = await createCard({ title, board: board._id });
    setCards((prev) => [...prev, card]);
  };

  const handleUpdate = async (id, data) => {
    const updated = await updateCard(id, data);
    setCards((prev) => prev.map((c) => (c._id === id ? updated : c)));
  };

  const handleDone = async (id, undo) => {
    const updated = await (undo ? undoDone(id) : markDone(id));
    setCards((prev) => prev.map((c) => (c._id === id ? updated : c)));
  };

  const handleDelete = async (id) => {
    await deleteCard(id);
    setCards((prev) => prev.filter((c) => c._id !== id));
    setOpenId(null);
  };

  const sorted = [...cards].sort((a, b) => a.position - b.position);
  const openCard = cards.find((c) => c._id === openId);

  return (
    <div className="bg-[#ebecf0] rounded-xl w-72 shrink-0 p-2 flex flex-col gap-2 h-fit">
      <BoardHeader
        title={board.title}
        isAdmin={isAdmin}
        onRename={(t) => onRename(board._id, t)}
        onDelete={() => onDelete(board)}
      />

      {loading && <p className="text-xs text-gray-500 px-2">Loading...</p>}
      {loadError && <p className="text-xs text-red-600 px-2">{loadError}</p>}

      {sorted.map((card) => (
        <Card key={card._id} card={card} onOpen={setOpenId} />
      ))}

      {isAdmin && <AddCardForm onAdd={handleAdd} />}

      {openCard && (
        <CardModal
          card={openCard}
          boardTitle={board.title}
          onClose={() => setOpenId(null)}
          isAdmin={isAdmin}
          onUpdate={handleUpdate}
          onDone={handleDone}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}