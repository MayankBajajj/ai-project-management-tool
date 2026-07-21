const ProjectMember = require("../models/ProjectMember");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const { ROLES } = require("../constants/roles");
const { joinUserToProjectRoom } = require("../socket/rooms");

const listMembers = async (projectId) => {
  const members = await ProjectMember.find({ projectId }).populate(
    "userId",
    "name email avatarUrl"
  );
  return members.map((m) => ({
    _id: m._id,
    role: m.role,
    joinedAt: m.joinedAt,
    user: m.userId,
  }));
};

// "Search & add" MVP invite flow — the inviter (admin/manager) picks an existing user
// and a role for them; the invitee never sets their own role.
const addMember = async ({ projectId, userId, role, invitedBy }) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const existing = await ProjectMember.findOne({ projectId, userId });
  if (existing) {
    throw new ApiError(400, "User is already a member of this project");
  }

  const member = await ProjectMember.create({
    projectId,
    userId,
    role: role || ROLES.EMPLOYEE,
    invitedBy,
  });
  await joinUserToProjectRoom(userId, projectId);
  return member;
};

const countAdmins = (projectId) =>
  ProjectMember.countDocuments({ projectId, role: ROLES.ADMIN });

const changeRole = async ({ projectId, memberId, role }) => {
  const member = await ProjectMember.findOne({ _id: memberId, projectId });
  if (!member) {
    throw new ApiError(404, "Member not found");
  }

  if (member.role === ROLES.ADMIN && role !== ROLES.ADMIN) {
    const adminCount = await countAdmins(projectId);
    if (adminCount <= 1) {
      throw new ApiError(400, "A project must have at least one admin");
    }
  }

  member.role = role;
  return member.save();
};

const removeMember = async ({ projectId, memberId }) => {
  const member = await ProjectMember.findOne({ _id: memberId, projectId });
  if (!member) {
    throw new ApiError(404, "Member not found");
  }

  if (member.role === ROLES.ADMIN) {
    const adminCount = await countAdmins(projectId);
    if (adminCount <= 1) {
      throw new ApiError(400, "A project must have at least one admin");
    }
  }

  await member.deleteOne();
};

module.exports = { listMembers, addMember, changeRole, removeMember };
