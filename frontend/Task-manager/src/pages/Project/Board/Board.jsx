import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { Plus } from "lucide-react";
import usePageTitle from "../../../hooks/usePageTitle";
import {
  fetchTasksThunk,
  updateTaskStatusThunk,
  moveTaskOptimistic,
  taskUpsertedFromSocket,
  taskRemovedFromSocket,
} from "../../../store/slices/tasksSlice";
import { fetchMembersThunk } from "../../../store/slices/membersSlice";
import { connectSocket } from "../../../services/socket";
import KanbanColumn from "../../../components/KanbanColumn/KanbanColumn";
import Button from "../../../components/Button/Button";
import TaskModal from "./TaskModal";
import "./Board.css";

const COLUMNS = [
  { status: "todo", title: "To Do" },
  { status: "in-progress", title: "In Progress" },
  { status: "done", title: "Done" },
];

const Board = () => {
  usePageTitle("Board");
  const { projectId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const tasks = useSelector((state) => state.tasks.items);
  const members = useSelector((state) => state.members.items);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchTasksThunk(projectId));
    dispatch(fetchMembersThunk(projectId));
  }, [projectId, dispatch]);

  // Live board sync: anyone else's status change, edit, or new/deleted task shows up
  // here immediately, not just after a refresh.
  useEffect(() => {
    // connectSocket() (not getSocket()) — on a fresh page load this effect can run
    // before App.jsx's own effect has created the socket yet (child effects fire
    // before parent effects), so getSocket() would return null and silently skip
    // the room join forever. connectSocket() is idempotent and safe to call from
    // here too; socket.io-client queues emits until the handshake completes.
    const socket = connectSocket();

    socket.emit("room:join", `project:${projectId}`);
    const onCreated = (task) => task.projectId === projectId && dispatch(taskUpsertedFromSocket(task));
    const onUpdated = (task) => task.projectId === projectId && dispatch(taskUpsertedFromSocket(task));
    const onDeleted = (task) => task.projectId === projectId && dispatch(taskRemovedFromSocket(task._id));

    socket.on("task:created", onCreated);
    socket.on("task:updated", onUpdated);
    socket.on("task:deleted", onDeleted);

    return () => {
      socket.emit("room:leave", `project:${projectId}`);
      socket.off("task:created", onCreated);
      socket.off("task:updated", onUpdated);
      socket.off("task:deleted", onDeleted);
    };
  }, [projectId, dispatch]);

  const handleDropTask = (taskId, status) => {
    const task = tasks.find((t) => t._id === taskId);
    if (!task || task.status === status) return;

    const order = tasks.filter((t) => t.status === status).length;
    dispatch(moveTaskOptimistic({ taskId, status, order }));
    dispatch(updateTaskStatusThunk({ taskId, status, order, projectId }));
  };

  return (
    <div className="board">
      <div className="board__toolbar">
        <p className="text-muted">Drag cards between columns to update status. Click a card to open it.</p>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          New Task
        </Button>
      </div>

      <div className="board__columns">
        {COLUMNS.map((column) => (
          <KanbanColumn
            key={column.status}
            title={column.title}
            status={column.status}
            tasks={tasks.filter((t) => t.status === column.status).sort((a, b) => a.order - b.order)}
            onCardClick={(task) => navigate(`/projects/${projectId}/tasks/${task._id}`)}
            onDropTask={handleDropTask}
          />
        ))}
      </div>

      <TaskModal isOpen={createOpen} onClose={() => setCreateOpen(false)} projectId={projectId} members={members} />
    </div>
  );
};

export default Board;
