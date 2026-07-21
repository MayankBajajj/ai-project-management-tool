const mongoose = require("mongoose");
const { ALL_ACTIVITY_TYPES } = require("../constants/activityTypes");

const ActivitySchema = new mongoose.Schema(
  {
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ALL_ACTIVITY_TYPES, required: true },
    // Free-form, type-specific details, e.g. { from: "todo", to: "done" } for a
    // status change, or { field: "title", from, to } for a generic field edit.
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

ActivitySchema.index({ taskId: 1, createdAt: 1 });

module.exports = mongoose.model("Activity", ActivitySchema);
