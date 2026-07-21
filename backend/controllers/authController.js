const asyncHandler = require("../utils/asyncHandler");
const authService = require("../services/auth.service");
const { acceptPendingInvitesForEmail } = require("../services/invite.service");

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, matches JWT expiry
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const { user, token } = await authService.registerUser({ name, email, password });
  const joinedProjectIds = await acceptPendingInvitesForEmail(user._id, email);

  res.cookie("token", token, cookieOptions);
  res.status(201).json({ user, joinedProjectIds });
});

// @desc    Login and receive a session cookie
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.loginUser({ email, password });
  const joinedProjectIds = await acceptPendingInvitesForEmail(user._id, email);

  res.cookie("token", token, cookieOptions);
  res.status(200).json({ user, joinedProjectIds });
});

// @desc    Clear the session cookie
// @route   POST /api/auth/logout
// @access  Private
const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token", { ...cookieOptions, maxAge: undefined });
  res.status(200).json({ message: "Logged out" });
});

// @desc    Get the currently logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ user: authService.sanitizeUser(req.user) });
});

module.exports = { register, login, logout, getMe };
