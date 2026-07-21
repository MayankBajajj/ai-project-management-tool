const mongoose = require("mongoose");
const { ALL_ROLES, ROLES } = require("../constants/roles");

const ProjectInviteSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ALL_ROLES, default: ROLES.EMPLOYEE },
    token: { type: String, required: true, unique: true },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted"], default: "pending" },
  },
  { timestamps: true }
);

// One pending invite per email per project — re-inviting updates the existing row
// (see invite.service.createInvite) rather than creating duplicates.
ProjectInviteSchema.index({ projectId: 1, email: 1 }, { unique: true });

module.exports = mongoose.model("ProjectInvite", ProjectInviteSchema);
