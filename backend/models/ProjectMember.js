const mongoose = require("mongoose");
const { ALL_ROLES, ROLES } = require("../constants/roles");

const ProjectMemberSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ALL_ROLES, default: ROLES.EMPLOYEE },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One membership row per user per project — role is always scoped to a single project.
ProjectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model("ProjectMember", ProjectMemberSchema);
