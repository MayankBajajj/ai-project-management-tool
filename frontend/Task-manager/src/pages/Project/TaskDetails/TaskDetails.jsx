import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, Trash2, Paperclip, Upload, X, Download } from "lucide-react";
import usePageTitle from "../../../hooks/usePageTitle";
import useAuth from "../../../hooks/useAuth";
import useProjectRole from "../../../hooks/useProjectRole";
import Card from "../../../components/Card/Card";
import Badge from "../../../components/Badge/Badge";
import Button from "../../../components/Button/Button";
import Avatar from "../../../components/Avatar/Avatar";
import AssigneePicker from "../../../components/AssigneePicker/AssigneePicker";
import {
  fetchTaskThunk,
  updateTaskThunk,
  updateTaskStatusThunk,
  deleteTaskThunk,
  addSubtaskThunk,
  toggleSubtaskThunk,
  uploadAttachmentThunk,
  deleteAttachmentThunk,
  taskUpsertedFromSocket,
} from "../../../store/slices/tasksSlice";
import { fetchMembersThunk } from "../../../store/slices/membersSlice";
import { fetchActivityThunk, fetchCommentsThunk, clearTaskDetail } from "../../../store/slices/taskDetailSlice";
import { formatBytes } from "../../../utils/formatBytes";
import { connectSocket } from "../../../services/socket";
import ActivityTimeline from "./ActivityTimeline";
import CommentSection from "./CommentSection";
import "./TaskDetails.css";

const toInputDate = (value) => (value ? value.slice(0, 10) : "");
const priorityVariant = { low: "neutral", medium: "warning", high: "danger" };
const statusLabel = { todo: "To Do", "in-progress": "In Progress", done: "Done" };

const TaskDetails = () => {
  const { projectId, taskId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { isAdminOrManager } = useProjectRole();
  const task = useSelector((state) => state.tasks.items.find((t) => t._id === taskId));
  const members = useSelector((state) => state.members.items);
  const activity = useSelector((state) => state.taskDetail.activity);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [tab, setTab] = useState("comments");
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    dispatch(fetchTaskThunk(taskId));
    dispatch(fetchMembersThunk(projectId));
    dispatch(fetchActivityThunk(taskId));
    dispatch(fetchCommentsThunk(taskId));
    return () => dispatch(clearTaskDetail());
  }, [taskId, projectId, dispatch]);

  // Live sync: if someone else changes this task (status, priority, assignee...)
  // while you're looking at it, reflect it immediately instead of a stale view.
  useEffect(() => {
    // connectSocket(), not getSocket() — see the identical note in Board.jsx.
    const socket = connectSocket();

    socket.emit("room:join", `task:${taskId}`);
    const onUpdated = (updatedTask) => updatedTask._id === taskId && dispatch(taskUpsertedFromSocket(updatedTask));
    const onDeleted = (deletedTask) => {
      if (deletedTask._id === taskId) navigate(`/projects/${projectId}/board`);
    };
    socket.on("task:updated", onUpdated);
    socket.on("task:deleted", onDeleted);

    return () => {
      socket.emit("room:leave", `task:${taskId}`);
      socket.off("task:updated", onUpdated);
      socket.off("task:deleted", onDeleted);
    };
  }, [taskId, projectId, dispatch, navigate]);

  usePageTitle(task ? task.title : "Task");

  if (!task) {
    return <p className="text-muted">Loading task…</p>;
  }

  const canEdit =
    isAdminOrManager || task.createdBy?._id === user._id || task.assignedTo?._id === user._id;

  const patchField = (data) => dispatch(updateTaskThunk({ taskId, data }));

  const handleAddSubtask = () => {
    if (!subtaskTitle.trim()) return;
    dispatch(addSubtaskThunk({ taskId, title: subtaskTitle.trim() }));
    setSubtaskTitle("");
  };

  const handleDelete = async () => {
    const result = await dispatch(deleteTaskThunk(taskId));
    if (deleteTaskThunk.fulfilled.match(result)) {
      navigate(`/projects/${projectId}/board`);
    }
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    await dispatch(uploadAttachmentThunk({ taskId, file }));
    setUploading(false);
  };

  const doneCount = task.subtasks.filter((s) => s.done).length;

  return (
    <div className="task-details">
      <Link to={`/projects/${projectId}/board`} className="task-details__back">
        <ArrowLeft size={14} /> Back to board
      </Link>

      <div className="task-details__layout">
        <div className="task-details__main">
          <Card>
            <div className="task-details__title-row">
              {canEdit ? (
                <input
                  className="task-details__title-input"
                  defaultValue={task.title}
                  onBlur={(e) => e.target.value.trim() && e.target.value !== task.title && patchField({ title: e.target.value.trim() })}
                />
              ) : (
                <h2>{task.title}</h2>
              )}
              {canEdit && (
                <Button variant="danger" size="sm" onClick={handleDelete}>
                  <Trash2 size={14} /> Delete
                </Button>
              )}
            </div>

            <div className="task-details__badges">
              <Badge variant="secondary">{statusLabel[task.status]}</Badge>
              <Badge variant={priorityVariant[task.priority]}>{task.priority}</Badge>
              {task.labels?.map((label) => (
                <Badge key={label} variant="neutral">
                  {label}
                </Badge>
              ))}
            </div>

            <div className="input-field">
              <label className="input-field__label">Description</label>
              <textarea
                className="input-field__control"
                rows={4}
                defaultValue={task.description}
                disabled={!canEdit}
                onBlur={(e) => e.target.value !== task.description && patchField({ description: e.target.value })}
              />
            </div>

            <div className="task-details__subtasks">
              <label className="input-field__label">
                Checklist {task.subtasks.length > 0 && `(${doneCount}/${task.subtasks.length})`}
              </label>
              {task.subtasks.map((subtask) => (
                <label key={subtask._id} className="task-details__subtask">
                  <input
                    type="checkbox"
                    checked={subtask.done}
                    onChange={() => dispatch(toggleSubtaskThunk({ taskId, subtaskId: subtask._id }))}
                  />
                  <span className={subtask.done ? "task-details__subtask-done" : ""}>{subtask.title}</span>
                </label>
              ))}
              <div className="task-details__subtask-add">
                <input
                  className="input-field__control"
                  placeholder="Add a checklist item"
                  value={subtaskTitle}
                  onChange={(e) => setSubtaskTitle(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddSubtask())}
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleAddSubtask}>
                  Add
                </Button>
              </div>
            </div>

            <div className="task-details__attachments">
              <div className="task-details__attachments-header">
                <label className="input-field__label">
                  <Paperclip size={14} /> Attachments
                </label>
                <input ref={fileInputRef} type="file" hidden onChange={handleFileSelected} />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={14} /> Upload
                </Button>
              </div>
              {task.attachments.length === 0 && <p className="text-subtle">No files yet.</p>}
              {task.attachments.map((file) => (
                <div key={file._id} className="task-details__attachment">
                  <a href={file.url} target="_blank" rel="noreferrer" className="task-details__attachment-name">
                    <Paperclip size={13} /> {file.originalName}
                  </a>
                  <span className="text-subtle">{formatBytes(file.size)}</span>
                  <a href={file.url} download className="task-details__attachment-action">
                    <Download size={14} />
                  </a>
                  {(isAdminOrManager || file.uploadedBy === user._id) && (
                    <button
                      className="task-details__attachment-action task-details__attachment-remove"
                      onClick={() => dispatch(deleteAttachmentThunk({ taskId, attachmentId: file._id }))}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="task-details__tabs">
              <button className={tab === "comments" ? "active" : ""} onClick={() => setTab("comments")}>
                Comments
              </button>
              <button className={tab === "activity" ? "active" : ""} onClick={() => setTab("activity")}>
                Activity ({activity.length})
              </button>
            </div>
            {tab === "comments" ? <CommentSection taskId={taskId} /> : <ActivityTimeline activity={activity} />}
          </Card>
        </div>

        <div className="task-details__sidebar">
          <Card className="task-details__info">
            <h3>Details</h3>

            <div className="task-details__info-row">
              <span className="text-subtle">Status</span>
              <select
                className="input-field__control"
                value={task.status}
                disabled={!canEdit}
                onChange={(e) => dispatch(updateTaskStatusThunk({ taskId, status: e.target.value, projectId }))}
              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div className="task-details__info-row">
              <span className="text-subtle">Priority</span>
              <select
                className="input-field__control"
                value={task.priority}
                disabled={!canEdit}
                onChange={(e) => patchField({ priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="task-details__info-row">
              <span className="text-subtle">Assignee</span>
              <AssigneePicker
                members={members}
                value={task.assignedTo?._id || ""}
                onChange={(userId) => patchField({ assignedTo: userId || null })}
                disabled={!canEdit}
              />
            </div>

            <div className="task-details__info-row">
              <span className="text-subtle">Reporter</span>
              <div className="task-details__reporter">
                <Avatar name={task.createdBy?.name} src={task.createdBy?.avatarUrl} size={22} />
                <span>{task.createdBy?.name}</span>
              </div>
            </div>

            <div className="task-details__info-row">
              <span className="text-subtle">Due date</span>
              <input
                className="input-field__control"
                type="date"
                defaultValue={toInputDate(task.dueDate)}
                disabled={!canEdit}
                onBlur={(e) => patchField({ dueDate: e.target.value || null })}
              />
            </div>

            <div className="task-details__info-row">
              <span className="text-subtle">Estimated time (h)</span>
              <input
                className="input-field__control"
                type="number"
                min="0"
                step="0.5"
                defaultValue={task.estimatedTime ?? ""}
                disabled={!canEdit}
                onBlur={(e) => patchField({ estimatedTime: e.target.value ? Number(e.target.value) : null })}
              />
            </div>

            <div className="task-details__info-row">
              <span className="text-subtle">Created</span>
              <span>{new Date(task.createdAt).toLocaleString()}</span>
            </div>
            <div className="task-details__info-row">
              <span className="text-subtle">Updated</span>
              <span>{new Date(task.updatedAt).toLocaleString()}</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TaskDetails;
