import { useEffect, useState } from "react";
import { getCards } from "../../api/cards";

export default function DeleteBoardDialog({ board, otherBoards, onClose, onConfirm }) {
  const [count, setCount] = useState(null);
  const [mode, setMode] = useState(otherBoards.length ? "move" : "delete");
  const [target, setTarget] = useState(otherBoards[0]?._id || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getCards(board._id)
      .then((cards) => setCount(cards.length))
      .catch(() => setError("Could not load the card count"));
  }, [board._id]);

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm(count > 0 && mode === "move" ? target : null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete the board");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex justify-center items-start pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl w-full max-w-md p-6 text-sm text-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold mb-2 break-words">Delete "{board.title}"?</h3>

        {count === null && !error && <p className="text-gray-500">Checking cards...</p>}

        {count === 0 && <p>This board is empty. It will be deleted.</p>}

        {count > 0 && (
          <div className="space-y-3">
            <p>
              This board has {count} card{count === 1 ? "" : "s"}.
            </p>

            {otherBoards.length > 0 && (
              <label className="flex items-start gap-2">
                <input
                  type="radio"
                  checked={mode === "move"}
                  onChange={() => setMode("move")}
                  className="mt-1"
                />
                <span className="flex-1">
                  Move the cards to another board first
                  <select
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    disabled={mode !== "move"}
                    className="block w-full mt-1 border border-gray-300 rounded px-2 py-1"
                  >
                    {otherBoards.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
            )}

            <label className="flex items-start gap-2">
              <input
                type="radio"
                checked={mode === "delete"}
                onChange={() => setMode("delete")}
                className="mt-1"
              />
              <span>
                Delete the board with its {count} card{count === 1 ? "" : "s"} (cannot be undone)
              </span>
            </label>
          </div>
        )}

        {error && <p className="text-red-600 mt-3">{error}</p>}

        <div className="flex justify-end gap-3 mt-5">
          <button onClick={onClose} className="text-gray-600 cursor-pointer">
            Cancel
          </button>
          <button
            onClick={confirm}
            disabled={busy || count === null}
            className="bg-red-600 text-white px-3 py-1 rounded disabled:opacity-60 cursor-pointer"
          >
            Delete board
          </button>
        </div>
      </div>
    </div>
  );
}