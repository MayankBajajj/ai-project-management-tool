const asyncHandler = require("../utils/asyncHandler");
const memberService = require("../services/member.service");
const inviteService = require("../services/invite.service");

// @desc    List all members of a project
// @route   GET /api/projects/:projectId/members
// @access  Private (project member)
const listMembers = asyncHandler(async (req, res) => {
  const members = await memberService.listMembers(req.params.projectId);
  res.status(200).json({ members });
});

// @desc    Add an existing user to the project with a role set by the inviter
// @route   POST /api/projects/:projectId/members
// @access  Private (project admin/manager)
const addMember = asyncHandler(async (req, res) => {
  const { userId, role } = req.body;
  const member = await memberService.addMember({
    projectId: req.params.projectId,
    userId,
    role,
    invitedBy: req.user._id,
  });
  res.status(201).json({ member });
});

// @desc    Change a member's role
// @route   PUT /api/projects/:projectId/members/:memberId
// @access  Private (project admin)
const changeRole = asyncHandler(async (req, res) => {
  const member = await memberService.changeRole({
    projectId: req.params.projectId,
    memberId: req.params.memberId,
    role: req.body.role,
  });
  res.status(200).json({ member });
});

// @desc    Remove a member from the project
// @route   DELETE /api/projects/:projectId/members/:memberId
// @access  Private (project admin/manager)
const removeMember = asyncHandler(async (req, res) => {
  await memberService.removeMember({
    projectId: req.params.projectId,
    memberId: req.params.memberId,
  });
  res.status(200).json({ message: "Member removed" });
});

// @desc    Add a member by email — joins them immediately if they already have an
//          account, otherwise creates a pending invite they accept just by
//          signing up/logging in with that email
// @route   POST /api/projects/:projectId/invites
// @access  Private (project admin/manager)
const createInvite = asyncHandler(async (req, res) => {
  const { email, role } = req.body;
  const result = await inviteService.inviteOrAddByEmail({
    projectId: req.params.projectId,
    email,
    role,
    invitedBy: req.user._id,
  });
  res.status(201).json(result);
});

module.exports = { listMembers, addMember, changeRole, removeMember, createInvite };
