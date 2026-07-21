import Avatar from "../../../components/Avatar/Avatar";
import "./ActivityTimeline.css";

const describe = (activity) => {
  const { type, meta = {} } = activity;
  switch (type) {
    case "task_created":
      return "created this task";
    case "status_changed":
      return `changed status from "${meta.from}" to "${meta.to}"`;
    case "priority_changed":
      return `changed priority from "${meta.from}" to "${meta.to}"`;
    case "assignee_changed":
      return meta.to ? "changed the assignee" : "unassigned this task";
    case "field_updated":
      return `updated ${meta.field}`;
    case "file_uploaded":
      return `uploaded "${meta.originalName}"`;
    case "file_deleted":
      return `removed "${meta.originalName}"`;
    case "comment_added":
      return "commented on this task";
    case "reply_added":
      return "replied to a comment";
    case "comment_edited":
      return "edited a comment";
    case "comment_deleted":
      return "deleted a comment";
    case "subtask_added":
      return `added checklist item "${meta.title}"`;
    case "subtask_toggled":
      return `marked "${meta.title}" as ${meta.done ? "done" : "not done"}`;
    default:
      return type;
  }
};

const ActivityTimeline = ({ activity }) => {
  if (activity.length === 0) {
    return <p className="text-muted">No activity yet.</p>;
  }

  return (
    <ul className="activity-timeline">
      {activity.map((entry) => (
        <li key={entry._id} className="activity-timeline__item">
          <Avatar name={entry.actor?.name} src={entry.actor?.avatarUrl} size={28} />
          <div className="activity-timeline__content">
            <p>
              <strong>{entry.actor?.name}</strong> {describe(entry)}
            </p>
            <span className="text-subtle">{new Date(entry.createdAt).toLocaleString()}</span>
          </div>
        </li>
      ))}
    </ul>
  );
};

export default ActivityTimeline;
