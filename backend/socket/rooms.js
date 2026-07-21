const { getIO } = require("./io");

// A user's sockets join their project's "presence:<id>" room (and every other
// project/task room) once, at connect time (see socket/index.js). If they're added
// to a project mid-session — an invite accepted, a member added via the REST API —
// their already-open socket(s) never see that new room without this: it reaches
// into whichever sockets are sitting in their permanent "user:<id>" room and joins
// them to the new room live, so presence/live-updates work without forcing a
// reconnect. No-op if the user has no open socket (io not initialized yet, or offline).
const joinUserToProjectRoom = async (userId, projectId) => {
  const io = getIO();
  if (!io) return;
  const sockets = await io.in(`user:${userId}`).fetchSockets();
  if (sockets.length === 0) return; // user has no open connection right now

  sockets.forEach((socket) => socket.join(`presence:${projectId}`));
  // The teammates already in this project's presence room have no way of knowing
  // this person just joined and is currently online — the last "user:online" they
  // saw for them (if any) was from a connect that predates this membership, so it
  // never reached this room. Announce it now that the room actually includes them.
  io.to(`presence:${projectId}`).emit("user:online", { userId: String(userId) });
};

module.exports = { joinUserToProjectRoom };
