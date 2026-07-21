const asyncHandler = require("../utils/asyncHandler");
const taskService = require("../services/task.service");
const activityService = require("../services/activity.service");

const actorFrom = (req) => ({ role: req.projectMember.role, userId: req.user._id });

// @desc    List all tasks for a project (Kanban board data)
// @route   GET /api/projects/:projectId/tasks
// @access  Private (project member)
const listTasks = asyncHandler(async (req, res) => {
  const tasks = await taskService.listTasksForProject(req.params.projectId);
  res.status(200).json({ tasks });
});

// @desc    Create a task in a project
// @route   POST /api/projects/:projectId/tasks
// @access  Private (project member)
const createTask = asyncHandler(async (req, res) => {
  const { title, description, priority, dueDate, assignedTo, labels, estimatedTime } = req.body;
  const task = await taskService.createTask({
    projectId: req.params.projectId,
    title,
    description,
    priority,
    dueDate,
    assignedTo,
    labels,
    estimatedTime,
    createdBy: req.user._id,
    role: req.projectMember.role,
  });
  res.status(201).json({ task });
});

// @desc    Get a single task
// @route   GET /api/tasks/:taskId
// @access  Private (project member)
const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.params.taskId);
  res.status(200).json({ task });
});

// @desc    Update a task's fields
// @route   PUT /api/tasks/:taskId
// @access  Private (admin/manager any task, employee own task only)
const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.params.taskId, req.body, actorFrom(req));
  res.status(200).json({ task });
});

// @desc    Move a task between Kanban columns
// @route   PATCH /api/tasks/:taskId/status
// @access  Private (any project member)
const updateStatus = asyncHandler(async (req, res) => {
  const task = await taskService.updateStatus(req.params.taskId, req.body, req.user._id);
  res.status(200).json({ task });
});

// @desc    Delete a task
// @route   DELETE /api/tasks/:taskId
// @access  Private (admin/manager any task, employee own task only)
const deleteTask = asyncHandler(async (req, res) => {
  await taskService.deleteTask(req.params.taskId, actorFrom(req));
  res.status(200).json({ message: "Task deleted" });
});

// @desc    Add a checklist item to a task
// @route   POST /api/tasks/:taskId/subtasks
// @access  Private (project member)
const addSubtask = asyncHandler(async (req, res) => {
  const task = await taskService.addSubtask(req.params.taskId, req.body.title, actorFrom(req));
  res.status(201).json({ task });
});

// @desc    Toggle a checklist item's completed state
// @route   PATCH /api/tasks/:taskId/subtasks/:subtaskId
// @access  Private (project member)
const toggleSubtask = asyncHandler(async (req, res) => {
  const task = await taskService.toggleSubtask(req.params.taskId, req.params.subtaskId, actorFrom(req));
  res.status(200).json({ task });
});

// @desc    Upload an attachment to a task
// @route   POST /api/tasks/:taskId/attachments
// @access  Private (project member)
const addAttachment = asyncHandler(async (req, res) => {
  const url = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
  const task = await taskService.addAttachment(req.params.taskId, {
    url,
    originalName: req.file.originalname,
    size: req.file.size,
    uploadedBy: req.user._id,
  });
  res.status(201).json({ task });
});

// @desc    Delete a task attachment (uploader, or admin/manager)
// @route   DELETE /api/tasks/:taskId/attachments/:attachmentId
// @access  Private (project member)
const deleteAttachment = asyncHandler(async (req, res) => {
  const task = await taskService.deleteAttachment(req.params.taskId, req.params.attachmentId, actorFrom(req));
  res.status(200).json({ task });
});

// @desc    Get the chronological activity timeline for a task
// @route   GET /api/tasks/:taskId/activity
// @access  Private (project member)
const getActivity = asyncHandler(async (req, res) => {
  const activity = await activityService.listForTask(req.params.taskId);
  res.status(200).json({ activity });
});

module.exports = {
  listTasks,
  createTask,
  getTask,
  updateTask,
  updateStatus,
  deleteTask,
  addSubtask,
  toggleSubtask,
  addAttachment,
  deleteAttachment,
  getActivity,
};
