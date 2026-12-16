import { useParams } from "react-router-dom";
import BoardCanvas from "../board/BoardCanvas";

export default function BoardsSlot({ boards, role, view, version = 0 }) {
  const { workspaceId } = useParams();
  return (
    <BoardCanvas
      key={`${view ?? "admin"}-${version}`}
      workspaceId={workspaceId}
      boards={boards}
      isAdmin={role !== "member"}
    />
  );
}