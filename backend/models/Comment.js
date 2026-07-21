const mongoose = require("mongoose");

const CommentSchema = new mongoose.Schema(
  {
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true },
    // Self-reference — null for a top-level comment, set for a reply. The UI renders
    // one level of nesting (replies grouped under their parent), but the schema
    // itself doesn't limit depth.
    parentComment: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    edited: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CommentSchema.index({ taskId: 1, createdAt: 1 });

module.exports = mongoose.model("Comment", CommentSchema);
