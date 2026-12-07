import { board } from "./data/board";
import List from "./components/board/List";

export default function App() {
  return (
    <div className="min-h-screen bg-[#0079bf] flex flex-col">
      <nav className="bg-black/30 text-white px-4 py-2 font-bold">Trello Clone</nav>

      <div className="px-4 py-3 text-white text-xl font-bold">{board.name}</div>

      <div className="flex gap-3 px-4 overflow-x-auto items-start">
        {board.lists.map((list) => (
          <List key={list.id} list={list} />
        ))}
      </div>
    </div>
  );
}