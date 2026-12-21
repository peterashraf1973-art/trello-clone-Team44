import { useState } from "react";
import { Droppable, Draggable } from "@hello-pangea/dnd";
import Card from "./Card";
import AddCardForm from "./AddCardForm";
import CardModal from "../card/CardModal";
import BoardHeader from "./BoardHeader";

// One column. The cards live in BoardCanvas so a card can be dragged to another board.
export default function Board({
  board, cards, loading, loadError, isAdmin,  onMoveLeft, onMoveRight,
  onRename, onDelete, onAddCard, onUpdateCard, onDone, onDeleteCard,
}) {
  const [openId, setOpenId] = useState(null);
  const openCard = cards.find((c) => c._id === openId);

  return (
    <div className="bg-[#ebecf0] rounded-xl w-full p-2 flex flex-col gap-2 h-fit">
      <BoardHeader
        title={board.title}
        isAdmin={isAdmin}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
        onRename={(t) => onRename(board._id, t)}
        onDelete={() => onDelete(board)}
      />

      {loading && <p className="text-xs text-gray-500 px-2">Loading...</p>}
      {loadError && <p className="text-xs text-red-600 px-2">Could not load cards</p>}

      <Droppable droppableId={board._id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex flex-col gap-2 min-h-[8px] max-h-[60vh] overflow-y-auto rounded-lg ${
              snapshot.isDraggingOver ? "bg-[#dcdfe4]" : ""
            }`}
          >
            {cards.map((card, index) => (
              <Draggable
                key={card._id}
                draggableId={card._id}
                index={index}
                isDragDisabled={!isAdmin}
              >
                {(drag, state) => (
                  <div
                    ref={drag.innerRef}
                    {...drag.draggableProps}
                    {...drag.dragHandleProps}
                    className={state.isDragging ? "rotate-2 shadow-lg" : ""}
                  >
                    <Card card={card} onOpen={setOpenId} />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      {isAdmin && <AddCardForm onAdd={(title) => onAddCard(board._id, title)} />}

      {openCard && openCard.canOpen !== false && (
        <CardModal
          card={openCard}
          boardTitle={board.title}
          isAdmin={isAdmin}
          onClose={() => setOpenId(null)}
          onUpdate={onUpdateCard}
          onDone={onDone}
          onDelete={async (id) => {
            await onDeleteCard(board._id, id);
            setOpenId(null);
          }}
        />
      )}
    </div>
  );
}