import List from "../components/board/List";
import { board, lists } from "../data/board";

export default function BoardPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: board.background }}>
      <nav className="bg-black/30 text-white px-4 py-2 font-bold">Trello Clone</nav>
      <div className="px-4 py-3 text-white text-xl font-bold">{board.title}</div>
      <div className="flex gap-3 px-4 overflow-x-auto items-start">
        {lists.map((list) => (
          <List key={list._id} list={list} boardId={board._id} />
        ))}
      </div>
    </div>
  );
}