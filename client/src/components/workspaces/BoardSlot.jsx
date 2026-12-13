// Placeholder for the cards developer's boards area. Replace the content, keep the props.
// view: "all" or "assigned" for members, null for admins and the owner.
export default function BoardsSlot({ boards, role, view }) {
  if (boards.length === 0) {
    return <p className="px-6 text-[#44546f]">No boards yet.</p>;
  }
  return (
    <div className="flex gap-3 px-6 pb-6 overflow-x-auto items-start" data-role={role} data-view={view}>
      {boards.map((board) => (
        <section key={board._id} className="w-72 shrink-0 rounded-xl bg-slate-100 border border-slate-200 p-3">
          <h2 className="text-sm font-bold text-slate-600">{board.title}</h2>
        </section>
      ))}
    </div>
  );
}