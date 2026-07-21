import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Send, X } from "lucide-react";
import Button from "../../../components/Button/Button";
import Avatar from "../../../components/Avatar/Avatar";
import CommentItem from "./CommentItem";
import { createCommentThunk } from "../../../store/slices/taskDetailSlice";
import "./CommentSection.css";

const CommentSection = ({ taskId }) => {
  const dispatch = useDispatch();
  const { comments, commentsStatus } = useSelector((state) => state.taskDetail);
  const members = useSelector((state) => state.members.items);
  const [content, setContent] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [mentionQuery, setMentionQuery] = useState(null); // string while a "@..." is being typed
  const [mentions, setMentions] = useState([]); // [{_id, name}]
  const [posting, setPosting] = useState(false);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [comments.length]);

  const handleContentChange = (event) => {
    const value = event.target.value;
    setContent(value);

    const caret = event.target.selectionStart;
    const uptoCaret = value.slice(0, caret);
    const match = uptoCaret.match(/@([\w.]*)$/);
    setMentionQuery(match ? match[1] : null);
  };

  const filteredMembers = members.filter((m) =>
    mentionQuery ? m.user.name.toLowerCase().includes(mentionQuery.toLowerCase()) : true
  );

  const insertMention = (member) => {
    const caret = textareaRef.current.selectionStart;
    const uptoCaret = content.slice(0, caret);
    const replaced = uptoCaret.replace(/@([\w.]*)$/, `@${member.user.name} `);
    const newContent = replaced + content.slice(caret);
    setContent(newContent);
    setMentionQuery(null);
    setMentions((prev) => (prev.some((m) => m._id === member.user._id) ? prev : [...prev, member.user]));
    textareaRef.current?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    // Only keep mentions whose @token is still actually present in the text.
    const activeMentions = mentions.filter((m) => content.includes(`@${m.name}`));
    await dispatch(
      createCommentThunk({
        taskId,
        content: content.trim(),
        parentComment: replyTo?._id || null,
        mentions: activeMentions.map((m) => m._id),
      })
    );
    setContent("");
    setMentions([]);
    setReplyTo(null);
    setPosting(false);
  };

  return (
    <div className="comment-section">
      <h3>Comments</h3>

      <div className="comment-section__list">
        {commentsStatus === "loading" && comments.length === 0 && (
          <p className="text-muted">Loading comments…</p>
        )}
        {commentsStatus === "succeeded" && comments.length === 0 && (
          <p className="text-muted">No comments yet — start the conversation.</p>
        )}
        {comments.map((comment) => (
          <CommentItem key={comment._id} comment={comment} taskId={taskId} onReply={setReplyTo} />
        ))}
        <div ref={bottomRef} />
      </div>

      <form className="comment-section__composer" onSubmit={handleSubmit}>
        {replyTo && (
          <div className="comment-section__replying-to">
            <span>
              Replying to <strong>{replyTo.author.name}</strong>
            </span>
            <button type="button" onClick={() => setReplyTo(null)}>
              <X size={14} />
            </button>
          </div>
        )}

        <div className="comment-section__input-wrap">
          <textarea
            ref={textareaRef}
            className="input-field__control"
            placeholder="Write a comment... use @ to mention someone"
            value={content}
            onChange={handleContentChange}
            rows={2}
          />
          <Button type="submit" size="sm" loading={posting} disabled={!content.trim()}>
            <Send size={14} />
          </Button>
        </div>

        {mentionQuery !== null && filteredMembers.length > 0 && (
          <ul className="comment-section__mentions">
            {filteredMembers.map((member) => (
              <li key={member.user._id} onClick={() => insertMention(member)}>
                <Avatar name={member.user.name} src={member.user.avatarUrl} size={22} />
                <span>{member.user.name}</span>
              </li>
            ))}
          </ul>
        )}
      </form>
    </div>
  );
};

export default CommentSection;
