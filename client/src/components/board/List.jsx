import { useEffect, useState } from "react";
import Card from "./Card";
import AddCardForm from "./AddCardForm";
import CardModal from "../card/CardModal";
import { getCards, createCard, updateCard, deleteCard } from "../../api/cards";

export default function List({ list, boardId }) {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    setLoading(true);
    getCards(list._id)
      .then((data) => {
        setCards(data);
        setLoadError("");
      })
      .catch(() => setLoadError("Could not load cards"))
      .finally(() => setLoading(false));
  }, [list._id]);

  // These three do NOT catch errors: AddCardForm and CardModal catch them
  // and show the message next to the form that caused it.
  const handleAdd = async (title) => {
    const card = await createCard({ title, list: list._id, board: boardId });
    setCards((prev) => [...prev, card]);
  };

  const handleUpdate = async (id, data) => {
    const updated = await updateCard(id, data);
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
      <h2 className="font-semibold text-sm text-gray-700 px-2 py-1">{list.title}</h2>

      {loading && <p className="text-xs text-gray-500 px-2">Loading...</p>}
      {loadError && <p className="text-xs text-red-600 px-2">{loadError}</p>}

      {sorted.map((card) => (
        <Card key={card._id} card={card} onOpen={setOpenId} />
      ))}

      <AddCardForm onAdd={handleAdd} />

      {openCard && (
        <CardModal
          card={openCard}
          listTitle={list.title}
          onClose={() => setOpenId(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}