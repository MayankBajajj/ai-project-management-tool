const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const UnreadStatus = require("../models/UnreadStatus");
const ProjectMember = require("../models/ProjectMember");
const Project = require("../models/Project");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const { isOnline } = require("../socket/presence");

const POPULATE = "name email avatarUrl lastSeenAt";

const buildDmKey = (userA, userB) => [String(userA), String(userB)].sort().join(":");

// Every project gets exactly one group chat, created alongside the project itself
// (see project.service.createProject) — this is the fallback for any project that
// existed before the chat feature shipped.
const getOrCreateProjectConversation = (projectId) =>
  Conversation.findOneAndUpdate(
    { projectId },
    { $setOnInsert: { type: "project", projectId } },
    { upsert: true, new: true }
  );

const getOrCreateDM = async (userA, userB) => {
  if (String(userA) === String(userB)) {
    throw new ApiError(400, "Cannot start a conversation with yourself");
  }
  const dmKey = buildDmKey(userA, userB);
  return Conversation.findOneAndUpdate(
    { dmKey },
    { $setOnInsert: { type: "dm", dmKey, participants: [userA, userB] } },
    { upsert: true, new: true }
  );
};

// Anyone who can see the conversation at all: a project member (for "project" type,
// where membership IS the conversation membership) or an explicit participant (for
// "dm" and "group", both of which store their own member list). Called before every
// read/write.
const assertParticipant = async (conversation, userId) => {
  if (conversation.type === "dm" || conversation.type === "group") {
    if (!conversation.participants.some((p) => String(p) === String(userId))) {
      throw new ApiError(403, "You are not part of this conversation");
    }
    return;
  }
  const membership = await ProjectMember.findOne({ projectId: conversation.projectId, userId });
  if (!membership) {
    throw new ApiError(403, "You are not a member of this project");
  }
};

// Custom sub-group within a project — any member can start one (matching the "search
// & add, simpler" MVP spirit already used for project invites), scoped to a subset of
// that project's members. Every proposed member must already be a project member;
// the creator is always included even if they forgot to include themselves.
const createGroupConversation = async ({ projectId, name, memberIds, createdBy }) => {
  if (!name?.trim()) throw new ApiError(400, "Group name is required");
  const uniqueIds = [...new Set([...memberIds.map(String), String(createdBy)])];
  const projectMemberCount = await ProjectMember.countDocuments({
    projectId,
    userId: { $in: uniqueIds },
  });
  if (projectMemberCount !== uniqueIds.length) {
    throw new ApiError(400, "All selected people must be members of this project");
  }
  return Conversation.create({
    type: "group",
    projectId,
    name: name.trim(),
    participants: uniqueIds,
    createdBy,
  });
};

const getConversationOr404 = async (conversationId) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) throw new ApiError(404, "Conversation not found");
  return conversation;
};

const unreadCountFor = async (conversationId, userId) => {
  const status = await UnreadStatus.findOne({ conversationId, user: userId });
  const lastReadAt = status?.lastReadAt || new Date(0);
  return Message.countDocuments({
    conversationId,
    createdAt: { $gt: lastReadAt },
    sender: { $ne: userId },
  });
};

// Every project conversation (lazily backfilled if missing) + every DM conversation,
// each shaped for the sidebar: a display name/avatar, the last message preview, and
// an unread count — sorted by most recent activity.
const listConversationsForUser = async (userId) => {
  const memberships = await ProjectMember.find({ userId }).select("projectId");
  const projectConversations = await Promise.all(
    memberships.map((m) => getOrCreateProjectConversation(m.projectId))
  );

  const dmConversations = await Conversation.find({ type: "dm", participants: userId });
  const groupConversations = await Conversation.find({ type: "group", participants: userId });

  const all = [...projectConversations, ...groupConversations, ...dmConversations];

  const shaped = await Promise.all(
    all.map(async (conversation) => {
      const unreadCount = await unreadCountFor(conversation._id, userId);
      if (conversation.type === "project") {
        const project = await Project.findById(conversation.projectId).select("name");
        return {
          _id: conversation._id,
          type: "project",
          projectId: conversation.projectId,
          name: project?.name || "Project",
          lastMessage: conversation.lastMessage,
          unreadCount,
        };
      }
      if (conversation.type === "group") {
        return {
          _id: conversation._id,
          type: "group",
          projectId: conversation.projectId,
          name: conversation.name,
          memberCount: conversation.participants.length,
          lastMessage: conversation.lastMessage,
          unreadCount,
        };
      }
      const otherUserId = conversation.participants.find((p) => String(p) !== String(userId));
      const otherUserDoc = await User.findById(otherUserId).select(POPULATE);
      // Computed fresh from the in-memory presence map on every request (not
      // pushed-event-derived) so a DM's online status is correct immediately —
      // including the case where the other person was already connected *before*
      // this DM conversation even existed, which no past "user:online" broadcast
      // could have reached.
      const otherUser = otherUserDoc && {
        ...otherUserDoc.toObject(),
        isOnline: isOnline(String(otherUserId)),
      };
      return {
        _id: conversation._id,
        type: "dm",
        otherUser,
        lastMessage: conversation.lastMessage,
        unreadCount,
      };
    })
  );

  return shaped.sort((a, b) => {
    const aTime = new Date(a.lastMessage?.createdAt || 0).getTime();
    const bTime = new Date(b.lastMessage?.createdAt || 0).getTime();
    return bTime - aTime;
  });
};

const listMessages = async (conversationId, userId, { before, limit = 30 } = {}) => {
  const conversation = await getConversationOr404(conversationId);
  await assertParticipant(conversation, userId);

  const filter = { conversationId };
  if (before) filter.createdAt = { $lt: new Date(before) };

  const messages = await Message.find(filter)
    .sort({ createdAt: -1 })
    .limit(Number(limit))
    .populate("sender", POPULATE);

  return messages.reverse();
};

const sendMessage = async ({ conversationId, sender, content, attachments = [] }) => {
  const conversation = await getConversationOr404(conversationId);
  await assertParticipant(conversation, sender);

  if (!content?.trim() && attachments.length === 0) {
    throw new ApiError(400, "Message cannot be empty");
  }

  const message = await Message.create({ conversationId, sender, content: content?.trim() || "", attachments });
  await message.populate("sender", POPULATE);

  conversation.lastMessage = {
    content: content?.trim() || (attachments.length ? "📎 Attachment" : ""),
    sender,
    createdAt: message.createdAt,
  };
  await conversation.save();

  // Sending implicitly marks the conversation read for the sender themselves.
  await UnreadStatus.findOneAndUpdate(
    { conversationId, user: sender },
    { lastReadAt: message.createdAt },
    { upsert: true }
  );

  return message;
};

const markRead = async (conversationId, userId) => {
  const conversation = await getConversationOr404(conversationId);
  await assertParticipant(conversation, userId);
  await UnreadStatus.findOneAndUpdate(
    { conversationId, user: userId },
    { lastReadAt: new Date() },
    { upsert: true }
  );
};

// Members of a project conversation (for room-broadcast/typing/presence purposes),
// or the explicit participant list for a "dm"/"group" conversation.
const getConversationMemberIds = async (conversation) => {
  if (conversation.type === "dm" || conversation.type === "group") {
    return conversation.participants.map(String);
  }
  const members = await ProjectMember.find({ projectId: conversation.projectId }).select("userId");
  return members.map((m) => String(m.userId));
};

module.exports = {
  getOrCreateProjectConversation,
  getOrCreateDM,
  createGroupConversation,
  assertParticipant,
  getConversationOr404,
  listConversationsForUser,
  listMessages,
  sendMessage,
  markRead,
  getConversationMemberIds,
};
