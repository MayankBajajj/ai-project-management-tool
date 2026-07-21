const bcrypt = require("bcryptjs");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { sanitizeUser, SALT_ROUNDS } = require("../services/auth.service");

// @desc    Update the logged-in user's own profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  user.name = req.body.name || user.name;
  user.email = req.body.email || user.email;

  if (req.body.password) {
    user.password = await bcrypt.hash(req.body.password, SALT_ROUNDS);
  }

  const updatedUser = await user.save();
  res.status(200).json({ user: sanitizeUser(updatedUser) });
});

// @desc    Upload/replace the logged-in user's avatar
// @route   POST /api/users/avatar
// @access  Private
const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "No file uploaded");
  }

  const avatarUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatarUrl },
    { new: true }
  );

  res.status(200).json({ user: sanitizeUser(user) });
});

// @desc    Search users by name/email (used by the "search & add" invite flow)
// @route   GET /api/users/search?q=
// @access  Private
const searchUsers = asyncHandler(async (req, res) => {
  const query = (req.query.q || "").trim();
  if (!query) {
    return res.status(200).json({ users: [] });
  }

  const users = await User.find({
    $or: [
      { name: { $regex: query, $options: "i" } },
      { email: { $regex: query, $options: "i" } },
    ],
  })
    .select("-password")
    .limit(10);

  res.status(200).json({ users });
});

module.exports = { updateProfile, uploadAvatar, searchUsers };
