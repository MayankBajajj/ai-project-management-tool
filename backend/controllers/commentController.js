const asyncHandler = require("../utils/asyncHandler");
const commentService = require("../services/comment.service");

// @desc    List all comments for a task, as a nested (one-level) thread
// @route   GET /api/tasks/:taskId/comments
// @access  Private (project member)
const listComments = asyncHandler(async (req, res) => {
  const comments = await commentService.listForTask(req.params.taskId);
  res.status(200).json({ comments });
});

// @desc    Add a comment, or a reply if `parentComment` is set
// @route   POST /api/tasks/:taskId/comments
// @access  Private (project member)
const createComment = asyncHandler(async (req, res) => {
  const comment = await commentService.createComment({
    taskId: req.params.taskId,
    projectId: req.projectId,
    author: req.user._id,
    content: req.body.content,
    parentComment: req.body.parentComment || null,
    mentions: req.body.mentions || [],
  });
  res.status(201).json({ comment });
});

// @desc    Edit your own comment
// @route   PUT /api/tasks/:taskId/comments/:commentId
// @access  Private (comment author)
const updateComment = asyncHandler(async (req, res) => {
  const comment = await commentService.updateComment({
    commentId: req.params.commentId,
    taskId: req.params.taskId,
    userId: req.user._id,
    role: req.projectMember.role,
    content: req.body.content,
  });
  res.status(200).json({ comment });
});

// @desc    Delete your own comment (or moderate anyone's, if admin/manager)
// @route   DELETE /api/tasks/:taskId/comments/:commentId
// @access  Private (comment author, or project admin/manager)
const deleteComment = asyncHandler(async (req, res) => {
  await commentService.deleteComment({
    commentId: req.params.commentId,
    taskId: req.params.taskId,
    userId: req.user._id,
    role: req.projectMember.role,
  });
  res.status(200).json({ message: "Comment deleted" });
});

module.exports = { listComments, createComment, updateComment, deleteComment };
