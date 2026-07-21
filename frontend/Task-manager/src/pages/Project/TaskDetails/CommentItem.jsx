import { useState } from "react";
import { useDispatch } from "react-redux";
import { Pencil, Trash2, Reply, Check, X } from "lucide-react";
import Avatar from "../../../components/Avatar/Avatar";
import Button from "../../../components/Button/Button";
import useAuth from "../../../hooks/useAuth";
import useProjectRole from "../../../hooks/useProjectRole";
import { updateCommentThunk, deleteCommentThunk } from "../../../store/slices/taskDetailSlice";
import "./CommentItem.css";

// Renders "@Name" mention tokens (matched against the comment's populated `mentions`
// list, not a regex over arbitrary text) as a highlighted span.
const renderContent = (content, mentions = []) => {
  if (!mentions.length) return content;
  let result = [content];
  mentions.forEach((user) => {
    const token = `@${user.name}`;
    result = result.flatMap((part) => {
      if (typeof part !== "string" || !part.includes(token)) return part;
      const pieces = part.split(token);
      return pieces.flatMap((piece, i) =>
        i < pieces.length - 1
          ? [piece, <span key={`${user._id}-${i}`} className="comment-item__mention">{token}</span>]
          : [piece]
      );
    });
  });
  return result;
};

const CommentItem = ({ comment, taskId, onReply, depth = 0 }) => {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { isAdminOrManager } = useProjectRole();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.content);

  const isOwn = comment.author._id === user._id;
  const canModerate = isOwn || isAdminOrManager;

  const handleSaveEdit = () => {
    if (!draft.trim()) return;
    dispatch(updateCommentThunk({ taskId, commentId: comment._id, content: draft.trim() }));
    setEditing(false);
  };

  const handleDelete = () => {
    dispatch(deleteCommentThunk({ taskId, commentId: comment._id }));
  };

  return (
    <div className={`comment-item ${depth > 0 ? "comment-item--reply" : ""}`}>
      <Avatar name={comment.author.name} src={comment.author.avatarUrl} size={32} />
      <div className="comment-item__body">
        <div className="comment-item__meta">
          <strong>{comment.author.name}</strong>
          <span className="text-subtle">{new Date(comment.createdAt).toLocaleString()}</span>
          {comment.edited && <span className="comment-item__edited">(edited)</span>}
        </div>

        {editing ? (
          <div className="comment-item__edit">
            <textarea
              className="input-field__control"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={2}
            />
            <div className="comment-item__edit-actions">
              <Button size="sm" onClick={handleSaveEdit}>
                <Check size={13} /> Save
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>
                <X size={13} /> Cancel
              </Button>
            </div>
          </div>
        ) : (
          <p className="comment-item__content">{renderContent(comment.content, comment.mentions)}</p>
        )}

        <div className="comment-item__actions">
          {depth === 0 && (
            <button onClick={() => onReply(comment)}>
              <Reply size={13} /> Reply
            </button>
          )}
          {canModerate && !editing && (
            <>
              {isOwn && (
                <button onClick={() => setEditing(true)}>
                  <Pencil size={13} /> Edit
                </button>
              )}
              <button onClick={handleDelete} className="comment-item__danger">
                <Trash2 size={13} /> Delete
              </button>
            </>
          )}
        </div>

        {comment.replies?.map((reply) => (
          <CommentItem key={reply._id} comment={reply} taskId={taskId} onReply={onReply} depth={depth + 1} />
        ))}
      </div>
    </div>
  );
};

export default CommentItem;
