const mongoose = require("mongoose");

// A private, single-user AI Q&A thread — deliberately NOT the Conversation/Message
// models used by human chat (those are built around Socket.io room delivery,
// UnreadStatus, and multi-participant permission checks that don't apply here).
// Threads are scoped by (user, projectId): projectId is null for the "global"
// thread (no project open) and a real id for a project-scoped thread, so switching
// projects naturally switches to that project's own history.
const AIChatMessageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
  },
  { timestamps: true }
);

AIChatMessageSchema.index({ user: 1, projectId: 1, createdAt: 1 });

module.exports = mongoose.model("AIChatMessage", AIChatMessageSchema);
