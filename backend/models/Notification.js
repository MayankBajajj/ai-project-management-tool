const mongoose = require("mongoose");
const { ALL_NOTIFICATION_TYPES } = require("../constants/notificationTypes");

const NotificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type: { type: String, enum: ALL_NOTIFICATION_TYPES, required: true },
    message: { type: String, required: true },
    // Where clicking the notification should take you.
    link: { type: String, default: "" },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

NotificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", NotificationSchema);
