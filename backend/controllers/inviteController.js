const asyncHandler = require("../utils/asyncHandler");
const inviteService = require("../services/invite.service");

// @desc    Look up an invite by its token (for the public invite landing page)
// @route   GET /api/invites/:token
// @access  Public
const getInvite = asyncHandler(async (req, res) => {
  const invite = await inviteService.getInviteByToken(req.params.token);
  res.status(200).json({ invite });
});

module.exports = { getInvite };
