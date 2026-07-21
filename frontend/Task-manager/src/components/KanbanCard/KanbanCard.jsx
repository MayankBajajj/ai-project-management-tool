import { CalendarDays, ListChecks } from "lucide-react";
import Avatar from "../Avatar/Avatar";
import Badge from "../Badge/Badge";
import "./KanbanCard.css";

const priorityVariant = { low: "neutral", medium: "warning", high: "danger" };

const KanbanCard = ({ task, onClick, onDragStart }) => {
  const doneCount = task.subtasks.filter((s) => s.done).length;

  return (
    <div
      className="kanban-card"
      draggable
      onDragStart={(event) => onDragStart(event, task)}
      onClick={() => onClick(task)}
    >
      <div className="kanban-card__header">
        <Badge variant={priorityVariant[task.priority]}>{task.priority}</Badge>
      </div>
      <p className="kanban-card__title">{task.title}</p>

      <div className="kanban-card__footer">
        {task.subtasks.length > 0 && (
          <span className="kanban-card__meta">
            <ListChecks size={13} />
            {doneCount}/{task.subtasks.length}
          </span>
        )}
        {task.dueDate && (
          <span className="kanban-card__meta">
            <CalendarDays size={13} />
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
        {task.assignedTo && (
          <Avatar name={task.assignedTo.name} src={task.assignedTo.avatarUrl} size={24} />
        )}
      </div>
    </div>
  );
};

export default KanbanCard;
