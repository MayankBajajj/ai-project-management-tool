const Task = require("../models/Task");
const ProjectMember = require("../models/ProjectMember");
const chatService = require("../services/chat.service");

// Generic room join/leave supports both chat rooms ("conversation:<id>") and task
// rooms ("task:<id>", used for live comments/activity on the Task Details page —
// see comment.service/activity.service, which already emit into "task:<id>").
// Each room type gets its own permission check before the socket is allowed to join.
const authorizeRoom = async (userId, room) => {
  const [type, id] = room.split(":");

  if (type === "conversation") {
    const conversation = await chatService.getConversationOr404(id);
    await chatService.assertParticipant(conversation, userId);
    return;
  }

  if (type === "task") {
    const task = await Task.findById(id);
    if (!task) throw new Error("Task not found");
    const membership = await ProjectMember.findOne({ projectId: task.projectId, userId });
    if (!membership) throw new Error("Not a project member");
    return;
  }

  if (type === "project") {
    const membership = await ProjectMember.findOne({ projectId: id, userId });
    if (!membership) throw new Error("Not a project member");
    return;
  }

  throw new Error("Unknown room");
};

const registerChatHandlers = (io, socket) => {
  socket.on("room:join", async (room, ack) => {
    try {
      await authorizeRoom(socket.userId, room);
      socket.join(room);
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, message: error.message });
    }
  });

  socket.on("room:leave", (room) => {
    socket.leave(room);
  });

  socket.on("message:send", async ({ conversationId, content, attachments }, ack) => {
    try {
      const message = await chatService.sendMessage({
        conversationId,
        sender: socket.userId,
        content,
        attachments,
      });
      io.to(`conversation:${conversationId}`).emit("message:receive", message);
      ack?.({ ok: true, message });
    } catch (error) {
      ack?.({ ok: false, message: error.message });
    }
  });

  // Without this check, any authenticated socket could broadcast a fake typing
  // event into an arbitrary conversation id — `socket.to(room)` only targets
  // sockets *in* that room, but the emitting socket never has to be one of them
  // itself. message:send/message:seen get this for free via chatService's own
  // assertParticipant call; these two don't go through the service layer, so it's
  // checked explicitly here instead.
  socket.on("typing:start", async ({ conversationId }) => {
    try {
      const conversation = await chatService.getConversationOr404(conversationId);
      await chatService.assertParticipant(conversation, socket.userId);
      socket.to(`conversation:${conversationId}`).emit("typing:start", {
        conversationId,
        userId: socket.userId,
        name: socket.user.name,
      });
    } catch {
      // Not a participant (or bad id) — silently drop rather than error the socket.
    }
  });

  socket.on("typing:stop", async ({ conversationId }) => {
    try {
      const conversation = await chatService.getConversationOr404(conversationId);
      await chatService.assertParticipant(conversation, socket.userId);
      socket.to(`conversation:${conversationId}`).emit("typing:stop", {
        conversationId,
        userId: socket.userId,
      });
    } catch {
      // Not a participant (or bad id) — silently drop rather than error the socket.
    }
  });

  socket.on("message:seen", async ({ conversationId }) => {
    try {
      await chatService.markRead(conversationId, socket.userId);
      io.to(`conversation:${conversationId}`).emit("message:seen", {
        conversationId,
        userId: socket.userId,
        at: new Date(),
      });
    } catch {
      // Best-effort — a failed read-receipt shouldn't crash the socket connection.
    }
  });
};

module.exports = registerChatHandlers;
