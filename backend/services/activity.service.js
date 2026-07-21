const Activity = require("../models/Activity");
const { getIO } = require("../socket/io");

// Fire-and-forget-ish, but still awaited by callers so a failure surfaces during
// development rather than silently vanishing. Every task mutation in task.service.js
// and comment.service.js calls this so the Activity Timeline is always complete
// without any endpoint having to remember to log it manually per-field.
const logActivity = async ({ taskId, projectId, actor, type, meta = {} }) => {
  const activity = await Activity.create({ taskId, projectId, actor, type, meta });
  const populated = await activity.populate("actor", "name email avatarUrl");

  const io = getIO();
  if (io) {
    io.to(`task:${taskId}`).emit("activity:new", populated);
  }

  return populated;
};

const listForTask = (taskId) =>
  Activity.find({ taskId }).sort({ createdAt: 1 }).populate("actor", "name email avatarUrl");

module.exports = { logActivity, listForTask };
