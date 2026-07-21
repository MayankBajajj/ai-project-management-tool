const mongoose = require("mongoose");
const { ALL_TASK_STATUSES, ALL_TASK_PRIORITIES, TASK_STATUS, TASK_PRIORITY } = require("../constants/taskEnums");

const subtaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    done: { type: Boolean, default: false },
  },
  { _id: true }
);

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    originalName: { type: String, required: true },
    size: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    priority: { type: String, enum: ALL_TASK_PRIORITIES, default: TASK_PRIORITY.MEDIUM },
    status: { type: String, enum: ALL_TASK_STATUSES, default: TASK_STATUS.TODO },
    dueDate: { type: Date },
    order: { type: Number, default: 0 },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    labels: [{ type: String, trim: true }],
    estimatedTime: { type: Number, default: null }, // hours
    subtasks: [subtaskSchema],
    attachments: [attachmentSchema],
  },
  { timestamps: true }
);

taskSchema.index({ projectId: 1, status: 1 });

module.exports = mongoose.model("Task", taskSchema);
