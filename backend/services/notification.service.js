const Notification = require("../models/Notification");
const { getIO } = require("../socket/io");

// Creates a notification and — once the Socket.io server is up (Feature 3) —
// pushes it live to the recipient's personal room (`user:<id>`), which is how the
// unread badge updates instantly instead of waiting for the next page load/poll.
const notify = async ({ recipient, actor, type, message, link, projectId, taskId, conversationId }) => {
  // Never notify yourself (e.g. commenting on your own task you're assigned to).
  if (actor && String(actor) === String(recipient)) return null;

  const created = await Notification.create({
    recipient,
    actor,
    type,
    message,
    link,
    projectId,
    taskId,
    conversationId,
  });
  const notification = await created.populate("actor", "name avatarUrl");

  const io = getIO();
  if (io) {
    io.to(`user:${recipient}`).emit("notification:new", notification);
  }

  return notification;
};

const notifyMany = (recipients, payload) =>
  Promise.all([...new Set(recipients.map(String))].map((recipient) => notify({ ...payload, recipient })));

const listForUser = (userId, { onlyUnread = false } = {}) => {
  const filter = { recipient: userId };
  if (onlyUnread) filter.read = false;
  return Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("actor", "name avatarUrl");
};

const unreadCount = (userId) => Notification.countDocuments({ recipient: userId, read: false });

const markRead = async (userId, notificationId) => {
  await Notification.updateOne({ _id: notificationId, recipient: userId }, { read: true });
};

const markAllRead = async (userId) => {
  await Notification.updateMany({ recipient: userId, read: false }, { read: true });
};

module.exports = { notify, notifyMany, listForUser, unreadCount, markRead, markAllRead };
