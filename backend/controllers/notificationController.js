const asyncHandler = require("../utils/asyncHandler");
const notificationService = require("../services/notification.service");

// @desc    List recent notifications for the current user
// @route   GET /api/notifications
// @access  Private
const listNotifications = asyncHandler(async (req, res) => {
  const notifications = await notificationService.listForUser(req.user._id);
  res.status(200).json({ notifications });
});

// @desc    Unread notification count (for the navbar badge)
// @route   GET /api/notifications/unread-count
// @access  Private
const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await notificationService.unreadCount(req.user._id);
  res.status(200).json({ count });
});

// @desc    Mark one notification as read
// @route   POST /api/notifications/:notificationId/read
// @access  Private
const markRead = asyncHandler(async (req, res) => {
  await notificationService.markRead(req.user._id, req.params.notificationId);
  res.status(200).json({ message: "Marked as read" });
});

// @desc    Mark every notification as read
// @route   POST /api/notifications/read-all
// @access  Private
const markAllRead = asyncHandler(async (req, res) => {
  await notificationService.markAllRead(req.user._id);
  res.status(200).json({ message: "All marked as read" });
});

module.exports = { listNotifications, getUnreadCount, markRead, markAllRead };
