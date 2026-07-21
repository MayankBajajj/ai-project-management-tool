import { useState } from "react";
import KanbanCard from "../KanbanCard/KanbanCard";
import "./KanbanColumn.css";

const KanbanColumn = ({ title, status, tasks, onCardClick, onDropTask }) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragStart = (event, task) => {
    event.dataTransfer.setData("text/plain", task._id);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragOver(false);
    const taskId = event.dataTransfer.getData("text/plain");
    onDropTask(taskId, status);
  };

  return (
    <div
      className={`kanban-column ${isDragOver ? "kanban-column--drag-over" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      <div className="kanban-column__header">
        <h3>{title}</h3>
        <span className="kanban-column__count">{tasks.length}</span>
      </div>

      <div className="kanban-column__list">
        {tasks.map((task) => (
          <KanbanCard
            key={task._id}
            task={task}
            onClick={onCardClick}
            onDragStart={handleDragStart}
          />
        ))}
        {tasks.length === 0 && <p className="kanban-column__empty">No tasks</p>}
      </div>
    </div>
  );
};

export default KanbanColumn;
