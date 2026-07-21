const Comment = require("../models/Comment");
const Task = require("../models/Task");
const ApiError = require("../utils/ApiError");
const { logActivity } = require("./activity.service");
const { notifyMany } = require("./notification.service");
const { ACTIVITY_TYPES } = require("../constants/activityTypes");
const { NOTIFICATION_TYPES } = require("../constants/notificationTypes");
const { ROLES } = require("../constants/roles");
const { getIO } = require("../socket/io");

const POPULATE = "name email avatarUrl";

// Flat list in, nested tree out — one level of nesting (a reply's own replies are
// flattened under the same top-level parent) which is what the UI renders. Comments
// are stored as a flat collection either way; this is purely a read-time shape.
const buildThread = (comments) => {
  const byId = new Map(comments.map((c) => [String(c._id), { ...c.toObject(), replies: [] }]));
  const roots = [];

  for (const comment of byId.values()) {
    if (comment.parentComment) {
      const parent = byId.get(String(comment.parentComment));
      if (parent) {
        parent.replies.push(comment);
        continue;
      }
    }
    roots.push(comment);
  }
  return roots;
};

const listForTask = async (taskId) => {
  const comments = await Comment.find({ taskId })
    .sort({ createdAt: 1 })
    .populate("author", POPULATE)
    .populate("mentions", POPULATE);
  return buildThread(comments);
};

const createComment = async ({ taskId, projectId, author, content, parentComment, mentions = [] }) => {
  if (parentComment) {
    const parent = await Comment.findOne({ _id: parentComment, taskId });
    if (!parent) throw new ApiError(404, "Parent comment not found");
  }

  const comment = await Comment.create({ taskId, projectId, author, content, parentComment, mentions });
  await comment.populate("author", POPULATE);
  await comment.populate("mentions", POPULATE);

  const task = await Task.findById(taskId);
  const activityType = parentComment ? ACTIVITY_TYPES.REPLY_ADDED : ACTIVITY_TYPES.COMMENT_ADDED;
  await logActivity({
    taskId,
    projectId,
    actor: author,
    type: activityType,
    meta: { commentId: comment._id, preview: content.slice(0, 140) },
  });

  // Notify: the task's assignee/creator (new top-level comment) or the parent
  // comment's author (reply), plus everyone explicitly @mentioned — minus the author.
  const notifyTargets = new Set();
  if (parentComment) {
    const parent = await Comment.findById(parentComment);
    if (parent) notifyTargets.add(String(parent.author));
  } else {
    if (task?.assignedTo) notifyTargets.add(String(task.assignedTo));
    if (task?.createdBy) notifyTargets.add(String(task.createdBy));
  }
  notifyTargets.delete(String(author));

  const link = `/projects/${projectId}/tasks/${taskId}`;
  await notifyMany([...notifyTargets], {
    actor: author,
    type: parentComment ? NOTIFICATION_TYPES.REPLY_ADDED : NOTIFICATION_TYPES.COMMENT_ADDED,
    message: parentComment ? "replied to a comment on your task" : "commented on your task",
    link,
    projectId,
    taskId,
  });

  if (mentions.length) {
    await notifyMany(
      mentions.filter((id) => String(id) !== String(author)),
      {
        actor: author,
        type: NOTIFICATION_TYPES.MENTIONED,
        message: "mentioned you in a comment",
        link,
        projectId,
        taskId,
      }
    );
  }

  const io = getIO();
  if (io) io.to(`task:${taskId}`).emit("comment:new", comment);

  return comment;
};

const assertOwnComment = (comment, userId) => {
  if (String(comment.author) !== String(userId)) {
    throw new ApiError(403, "You can only edit or delete your own comments");
  }
};

const updateComment = async ({ commentId, taskId, userId, role, content }) => {
  const comment = await Comment.findOne({ _id: commentId, taskId });
  if (!comment) throw new ApiError(404, "Comment not found");
  assertOwnComment(comment, userId);

  comment.content = content;
  comment.edited = true;
  await comment.save();
  await comment.populate("author", POPULATE);
  await comment.populate("mentions", POPULATE);

  await logActivity({
    taskId,
    projectId: comment.projectId,
    actor: userId,
    type: ACTIVITY_TYPES.COMMENT_EDITED,
    meta: { commentId: comment._id },
  });

  const io = getIO();
  if (io) io.to(`task:${taskId}`).emit("comment:updated", comment);

  return comment;
};

// Admins/managers can moderate (delete anyone's comment); everyone else only their own.
const deleteComment = async ({ commentId, taskId, userId, role }) => {
  const comment = await Comment.findOne({ _id: commentId, taskId });
  if (!comment) throw new ApiError(404, "Comment not found");
  if (role !== ROLES.ADMIN && role !== ROLES.MANAGER) {
    assertOwnComment(comment, userId);
  }

  // Replies to this comment become orphaned top-level entries rather than being
  // recursively deleted, so a moderation action never silently wipes a whole
  // sub-thread other people wrote.
  await Comment.updateMany({ parentComment: commentId }, { parentComment: null });
  await comment.deleteOne();

  await logActivity({
    taskId,
    projectId: comment.projectId,
    actor: userId,
    type: ACTIVITY_TYPES.COMMENT_DELETED,
    meta: { commentId },
  });

  const io = getIO();
  if (io) io.to(`task:${taskId}`).emit("comment:deleted", { commentId });
};

module.exports = { listForTask, createComment, updateComment, deleteComment };
