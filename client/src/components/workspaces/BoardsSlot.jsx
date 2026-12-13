import { useParams } from "react-router-dom";
import BoardCanvas from "../board/BoardCanvas";

export default function BoardsSlot({ boards, role, view }) {
  const { workspaceId } = useParams();
  return (
    <BoardCanvas
      key={view ?? "admin"}
      workspaceId={workspaceId}
      boards={boards}
      isAdmin={role !== "member"}
    />
  );
}