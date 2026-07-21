const { Server } = require("socket.io");
const socketAuthenticate = require("./authenticate");
const registerChatHandlers = require("./chatHandlers");
const { markOnline, markOffline } = require("./presence");
const { init } = require("./io");
const ProjectMember = require("../models/ProjectMember");
const Conversation = require("../models/Conversation");
const User = require("../models/User");

// Every project this user belongs to gets a "presence:<projectId>" room, and every
// DM partner is notified directly via their personal "user:<id>" room — between the
// two, online/offline broadcasts reach everyone who'd plausibly want to see them
// without the server needing to track "who's viewing whose profile" explicitly.
const getPresenceAudience = async (userId) => {
  const memberships = await ProjectMember.find({ userId }).select("projectId");
  const projectRooms = memberships.map((m) => `presence:${m.projectId}`);

  const dms = await Conversation.find({ type: "dm", participants: userId }).select("participants");
  const dmPartnerRooms = dms.map((c) => {
    const partner = c.participants.find((p) => String(p) !== String(userId));
    return `user:${partner}`;
  });

  return [...projectRooms, ...dmPartnerRooms];
};

const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  });
  init(io);

  io.use(socketAuthenticate);

  io.on("connection", async (socket) => {
    const { userId } = socket;
    socket.join(`user:${userId}`);

    // Registered synchronously, before any `await`, so the listeners exist the
    // instant the client sees "connect" and can start emitting. The client doesn't
    // wait for this handler's async work below to finish — if a client-emitted
    // event (e.g. "room:join") arrived before registerChatHandlers ran, Socket.io
    // silently drops it (no listener, no error, no ack) since it doesn't buffer
    // unhandled events. This was a real, intermittent bug: a fast client (page
    // already rendered, effect firing on mount) could join a room's *ack* would
    // simply never come back, and any broadcast into a room it silently failed to
    // join would never arrive — with nothing in the logs to explain why.
    registerChatHandlers(io, socket);

    const memberships = await ProjectMember.find({ userId }).select("projectId");
    memberships.forEach((m) => socket.join(`presence:${m.projectId}`));

    const wasOffline = markOnline(userId, socket.id);
    if (wasOffline) {
      const audience = await getPresenceAudience(userId);
      audience.forEach((room) => io.to(room).emit("user:online", { userId }));
    }

    socket.on("disconnect", async () => {
      const nowOffline = markOffline(userId, socket.id);
      if (nowOffline) {
        await User.findByIdAndUpdate(userId, { lastSeenAt: new Date() });
        const audience = await getPresenceAudience(userId);
        audience.forEach((room) => io.to(room).emit("user:offline", { userId, lastSeenAt: new Date() }));
      }
    });
  });

  return io;
};

module.exports = initSocket;
