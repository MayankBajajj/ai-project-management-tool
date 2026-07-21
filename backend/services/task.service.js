const Task = require("../models/Task");
const ApiError = require("../utils/ApiError");
const { ROLES } = require("../constants/roles");
const { TASK_STATUS } = require("../constants/taskEnums");
const { ACTIVITY_TYPES } = require("../constants/activityTypes");
const { NOTIFICATION_TYPES } = require("../constants/notificationTypes");
const { logActivity } = require("./activity.service");
const { notify, notifyMany } = require("./notification.service");
const { getIO } = require("../socket/io");

const POPULATE = "name email avatarUrl";

// Every mutation below returns the task via this so the UI never sees `assignedTo`/
// `createdBy` collapse back to a bare ObjectId after an edit — a real bug in an
// earlier version, where only `assignedTo` was re-populated and the Reporter field
// on the Task Details page would blank out to "?" after any update.
const populateTask = (task) =>
  task.populate([
    { path: "assignedTo", select: POPULATE },
    { path: "createdBy", select: POPULATE },
  ]);

// Pushes the change to everyone currently looking at this project's board
// (`project:<id>`) and anyone with this specific task's details page open
// (`task:<id>`) — this is what makes a status change (drag-and-drop, or the
// dropdown on the Task Details page) show up live on other members' screens
// instead of only after a manual refresh.
const broadcastTask = (event, task) => {
  const io = getIO();
  if (!io) return;
  io.to(`project:${task.projectId}`).emit(event, task);
  io.to(`task:${task._id}`).emit(event, task);
};

const finishTask = async (task, event = "task:updated") => {
  const populated = await populateTask(task);
  broadcastTask(event, populated);
  return populated;
};

const canManageAnyTask = (role) => role === ROLES.ADMIN || role === ROLES.MANAGER;

const assertCanEditTask = (task, { role, userId }) => {
  if (canManageAnyTask(role)) return;
  if (String(task.createdBy) !== String(userId) && String(task.assignedTo) !== String(userId)) {
    throw new ApiError(403, "You can only edit your own tasks");
  }
};

const listTasksForProject = (projectId) =>
  Task.find({ projectId }).populate("assignedTo", POPULATE).populate("createdBy", POPULATE).sort({ order: 1 });

const getNextOrder = async (projectId, status) => {
  const count = await Task.countDocuments({ projectId, status });
  return count;
};

const createTask = async ({
  projectId,
  title,
  description,
  priority,
  dueDate,
  assignedTo,
  labels,
  estimatedTime,
  createdBy,
  role,
}) => {
  // Employees may create tasks but only assign them to themselves.
  if (role === ROLES.EMPLOYEE && assignedTo && String(assignedTo) !== String(createdBy)) {
    throw new ApiError(403, "You can only assign tasks to yourself");
  }

  const order = await getNextOrder(projectId, TASK_STATUS.TODO);
  const finalAssignee = role === ROLES.EMPLOYEE ? createdBy : assignedTo || null;
  const task = await Task.create({
    projectId,
    title,
    description,
    priority,
    dueDate,
    assignedTo: finalAssignee,
    labels,
    estimatedTime,
    createdBy,
    order,
  });

  await logActivity({
    taskId: task._id,
    projectId,
    actor: createdBy,
    type: ACTIVITY_TYPES.TASK_CREATED,
    meta: { title },
  });

  if (finalAssignee) {
    await notify({
      recipient: finalAssignee,
      actor: createdBy,
      type: NOTIFICATION_TYPES.TASK_ASSIGNED,
      message: `assigned you a task: "${title}"`,
      link: `/projects/${projectId}/tasks/${task._id}`,
      projectId,
      taskId: task._id,
    });
  }

  return finishTask(task, "task:created");
};

const getTaskById = async (taskId) => {
  const task = await Task.findById(taskId).populate("assignedTo", POPULATE).populate("createdBy", POPULATE);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  return task;
};

// Diffs the incoming fields against the current task, applies each change, and logs
// one Activity entry per changed field so the timeline reads like a real audit log
// ("Priority changed from Medium to High") instead of one opaque "task updated" line.
const updateTask = async (taskId, updates, actor) => {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  assertCanEditTask(task, actor);

  const projectId = task.projectId;
  const changes = [];

  const applyField = (field, activityType, formatMeta) => {
    if (updates[field] === undefined) return;
    const from = task[field];
    const to = updates[field];
    const changed =
      field === "dueDate" ? String(from || "") !== String(to || "") : String(from ?? "") !== String(to ?? "");
    if (!changed) return;
    task[field] = to;
    changes.push({ type: activityType, meta: formatMeta ? formatMeta(from, to) : { field, from, to } });
  };

  applyField("title", ACTIVITY_TYPES.FIELD_UPDATED, (from, to) => ({ field: "title", from, to }));
  applyField("description", ACTIVITY_TYPES.FIELD_UPDATED, () => ({ field: "description" }));
  applyField("priority", ACTIVITY_TYPES.PRIORITY_CHANGED, (from, to) => ({ from, to }));
  applyField("dueDate", ACTIVITY_TYPES.FIELD_UPDATED, (from, to) => ({ field: "dueDate", from, to }));
  applyField("labels", ACTIVITY_TYPES.FIELD_UPDATED, (from, to) => ({ field: "labels", from, to }));
  applyField("estimatedTime", ACTIVITY_TYPES.FIELD_UPDATED, (from, to) => ({ field: "estimatedTime", from, to }));

  let newAssignee;
  if (updates.assignedTo !== undefined && String(task.assignedTo || "") !== String(updates.assignedTo || "")) {
    newAssignee = updates.assignedTo || null;
    changes.push({
      type: ACTIVITY_TYPES.ASSIGNEE_CHANGED,
      meta: { from: task.assignedTo, to: newAssignee },
    });
    task.assignedTo = newAssignee;
  }

  await task.save();

  for (const change of changes) {
    await logActivity({ taskId, projectId, actor: actor.userId, type: change.type, meta: change.meta });
  }

  if (newAssignee) {
    await notify({
      recipient: newAssignee,
      actor: actor.userId,
      type: NOTIFICATION_TYPES.TASK_ASSIGNED,
      message: `assigned you a task: "${task.title}"`,
      link: `/projects/${projectId}/tasks/${taskId}`,
      projectId,
      taskId,
    });
  }

  return finishTask(task);
};

// Drag-and-drop status change — any project member may move a card, regardless of role.
const updateStatus = async (taskId, { status, order }, actorUserId) => {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  const from = task.status;
  task.status = status;
  task.order = order ?? (await getNextOrder(task.projectId, status));
  await task.save();

  if (from !== status) {
    await logActivity({
      taskId,
      projectId: task.projectId,
      actor: actorUserId,
      type: ACTIVITY_TYPES.STATUS_CHANGED,
      meta: { from, to: status },
    });
  }

  return finishTask(task);
};

const deleteTask = async (taskId, actor) => {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  assertCanEditTask(task, actor);
  await task.deleteOne();
  broadcastTask("task:deleted", { _id: taskId, projectId: task.projectId });
};

const addSubtask = async (taskId, title, actor) => {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  task.subtasks.push({ title });
  await task.save();
  await logActivity({
    taskId,
    projectId: task.projectId,
    actor: actor.userId,
    type: ACTIVITY_TYPES.SUBTASK_ADDED,
    meta: { title },
  });
  return finishTask(task);
};

const toggleSubtask = async (taskId, subtaskId, actor) => {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  const subtask = task.subtasks.id(subtaskId);
  if (!subtask) {
    throw new ApiError(404, "Subtask not found");
  }
  subtask.done = !subtask.done;
  await task.save();
  await logActivity({
    taskId,
    projectId: task.projectId,
    actor: actor.userId,
    type: ACTIVITY_TYPES.SUBTASK_TOGGLED,
    meta: { title: subtask.title, done: subtask.done },
  });
  return finishTask(task);
};

const addAttachment = async (taskId, { url, originalName, size, uploadedBy }) => {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  task.attachments.push({ url, originalName, size, uploadedBy });
  await task.save();
  await logActivity({
    taskId,
    projectId: task.projectId,
    actor: uploadedBy,
    type: ACTIVITY_TYPES.FILE_UPLOADED,
    meta: { originalName },
  });

  const notifyTargets = [task.assignedTo, task.createdBy].filter(Boolean);
  if (notifyTargets.length) {
    await notifyMany(notifyTargets, {
      actor: uploadedBy,
      type: NOTIFICATION_TYPES.FILE_UPLOADED,
      message: `uploaded "${originalName}" to a task`,
      link: `/projects/${task.projectId}/tasks/${taskId}`,
      projectId: task.projectId,
      taskId,
    });
  }
  return finishTask(task);
};

const deleteAttachment = async (taskId, attachmentId, actor) => {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  const attachment = task.attachments.id(attachmentId);
  if (!attachment) {
    throw new ApiError(404, "Attachment not found");
  }
  if (!canManageAnyTask(actor.role) && String(attachment.uploadedBy) !== String(actor.userId)) {
    throw new ApiError(403, "You can only delete files you uploaded");
  }
  const { originalName } = attachment;
  attachment.deleteOne();
  await task.save();
  await logActivity({
    taskId,
    projectId: task.projectId,
    actor: actor.userId,
    type: ACTIVITY_TYPES.FILE_DELETED,
    meta: { originalName },
  });
  return finishTask(task);
};

module.exports = {
  listTasksForProject,
  createTask,
  getTaskById,
  updateTask,
  updateStatus,
  deleteTask,
  addSubtask,
  toggleSubtask,
  addAttachment,
  deleteAttachment,
};
