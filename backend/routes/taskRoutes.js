const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const { resolveProjectFromTask, loadProjectMember } = require("../middlewares/loadProjectMember");
const validateRequest = require("../middlewares/validateRequest");
const upload = require("../middlewares/uploadMiddleware");
const {
  updateTaskValidator,
  updateStatusValidator,
  addSubtaskValidator,
} = require("../validators/task.validator");
const { createCommentValidator, updateCommentValidator } = require("../validators/comment.validator");
const {
  getTask,
  updateTask,
  updateStatus,
  deleteTask,
  addSubtask,
  toggleSubtask,
  addAttachment,
  deleteAttachment,
  getActivity,
} = require("../controllers/taskController");
const {
  listComments,
  createComment,
  updateComment,
  deleteComment,
} = require("../controllers/commentController");

const router = express.Router();

// Every task route needs to resolve which project the task belongs to before the
// standard project-membership check can run. The path pattern here (not a bare
// `.use()`) is required for Express to populate req.params.taskId before these run.
router.use(protect);
router.use("/:taskId", resolveProjectFromTask, loadProjectMember);

router.get("/:taskId", getTask);
router.put("/:taskId", updateTaskValidator, validateRequest, updateTask);
router.patch("/:taskId/status", updateStatusValidator, validateRequest, updateStatus);
router.delete("/:taskId", deleteTask);
router.post("/:taskId/subtasks", addSubtaskValidator, validateRequest, addSubtask);
router.patch("/:taskId/subtasks/:subtaskId", toggleSubtask);
router.post("/:taskId/attachments", upload.single("file"), addAttachment);
router.delete("/:taskId/attachments/:attachmentId", deleteAttachment);

router.get("/:taskId/activity", getActivity);

router.get("/:taskId/comments", listComments);
router.post("/:taskId/comments", createCommentValidator, validateRequest, createComment);
router.put("/:taskId/comments/:commentId", updateCommentValidator, validateRequest, updateComment);
router.delete("/:taskId/comments/:commentId", deleteComment);

module.exports = router;
