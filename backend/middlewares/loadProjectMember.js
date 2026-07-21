const ProjectMember = require("../models/ProjectMember");
const Task = require("../models/Task");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// For routes nested under /api/tasks/:taskId (not /api/projects/:projectId/...), this
// resolves the task's projectId first so loadProjectMember can run the same check.
const resolveProjectFromTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.taskId);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  req.projectId = task.projectId;
  req.task = task;
  next();
});

// Resolves the logged-in user's membership row for the project referenced by
// req.params.projectId (or req.projectId, set by an earlier middleware such as
// resolveProjectFromTask) and attaches it as req.projectMember. Must run after `protect`.
const loadProjectMember = asyncHandler(async (req, res, next) => {
  const projectId = req.params.projectId || req.projectId;
  if (!projectId) {
    throw new ApiError(400, "Project id is required");
  }

  const membership = await ProjectMember.findOne({
    projectId,
    userId: req.user._id,
  });

  if (!membership) {
    throw new ApiError(403, "You are not a member of this project");
  }

  req.projectId = projectId;
  req.projectMember = membership;
  next();
});

// Restricts a route to specific per-project roles. Must run after loadProjectMember.
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.projectMember || !allowedRoles.includes(req.projectMember.role)) {
    throw new ApiError(403, "You do not have permission to perform this action");
  }
  next();
};

module.exports = { loadProjectMember, authorize, resolveProjectFromTask };
