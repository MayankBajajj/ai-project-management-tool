const crypto = require("crypto");
const User = require("../models/User");
const Project = require("../models/Project");
const ProjectMember = require("../models/ProjectMember");
const ProjectInvite = require("../models/ProjectInvite");
const ApiError = require("../utils/ApiError");
const { ROLES } = require("../constants/roles");
const { joinUserToProjectRoom } = require("../socket/rooms");

const generateToken = () => crypto.randomBytes(24).toString("hex");

// Single entry point for "add this email to the project": if the email already
// belongs to a registered user, add them as a member immediately (no invite needed).
// Otherwise create/refresh a pending invite the admin can share as a link — the
// person is added automatically the moment they sign up or log in with that email
// (see acceptPendingInvitesForEmail, called from authController).
const inviteOrAddByEmail = async ({ projectId, email, role, invitedBy }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    const alreadyMember = await ProjectMember.findOne({ projectId, userId: existingUser._id });
    if (alreadyMember) {
      throw new ApiError(400, "This person is already a member of the project");
    }
    const member = await ProjectMember.create({
      projectId,
      userId: existingUser._id,
      role: role || ROLES.EMPLOYEE,
      invitedBy,
    });
    await joinUserToProjectRoom(existingUser._id, projectId);
    return { type: "member", member };
  }

  const invite = await ProjectInvite.findOneAndUpdate(
    { projectId, email: normalizedEmail },
    {
      projectId,
      email: normalizedEmail,
      role: role || ROLES.EMPLOYEE,
      token: generateToken(),
      invitedBy,
      status: "pending",
    },
    { upsert: true, new: true }
  );
  return { type: "invite", invite };
};

const getInviteByToken = async (token) => {
  const invite = await ProjectInvite.findOne({ token, status: "pending" });
  if (!invite) {
    throw new ApiError(404, "This invite is invalid or has already been used");
  }
  const project = await Project.findById(invite.projectId);
  return { email: invite.email, role: invite.role, projectId: invite.projectId, projectName: project?.name };
};

// Called after a successful register/login — joins the user to every project they
// have a pending invite for, keyed purely by email match.
const acceptPendingInvitesForEmail = async (userId, email) => {
  const normalizedEmail = email.trim().toLowerCase();
  const invites = await ProjectInvite.find({ email: normalizedEmail, status: "pending" });

  for (const invite of invites) {
    const alreadyMember = await ProjectMember.findOne({ projectId: invite.projectId, userId });
    if (!alreadyMember) {
      await ProjectMember.create({
        projectId: invite.projectId,
        userId,
        role: invite.role,
        invitedBy: invite.invitedBy,
      });
    }
    invite.status = "accepted";
    await invite.save();
  }

  return invites.map((invite) => String(invite.projectId));
};

module.exports = { inviteOrAddByEmail, getInviteByToken, acceptPendingInvitesForEmail };
