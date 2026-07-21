// In-memory online-presence tracking — a user can have multiple sockets open (two
// browser tabs), so this maps userId -> Set of socket ids and only reports "offline"
// once the very last socket for that user disconnects. Deliberately not persisted to
// the DB (presence is inherently ephemeral and would just go stale on a server
// restart); User.lastSeenAt is the only thing written to disk, on disconnect.
const onlineUsers = new Map();

const markOnline = (userId, socketId) => {
  const wasOffline = !onlineUsers.has(userId) || onlineUsers.get(userId).size === 0;
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socketId);
  return wasOffline; // true the first time this user comes online across all tabs
};

const markOffline = (userId, socketId) => {
  const sockets = onlineUsers.get(userId);
  if (!sockets) return true;
  sockets.delete(socketId);
  const nowOffline = sockets.size === 0;
  if (nowOffline) onlineUsers.delete(userId);
  return nowOffline;
};

const isOnline = (userId) => onlineUsers.has(userId);

module.exports = { markOnline, markOffline, isOnline };
