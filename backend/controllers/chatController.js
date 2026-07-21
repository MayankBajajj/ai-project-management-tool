const asyncHandler = require("../utils/asyncHandler");
const chatService = require("../services/chat.service");

// @desc    List every conversation (project group chats + DMs) for the current user
// @route   GET /api/chat/conversations
// @access  Private
const listConversations = asyncHandler(async (req, res) => {
  const conversations = await chatService.listConversationsForUser(req.user._id);
  res.status(200).json({ conversations });
});

// @desc    Get (paginated) message history for a conversation
// @route   GET /api/chat/conversations/:conversationId/messages?before=&limit=
// @access  Private (conversation participant)
const listMessages = asyncHandler(async (req, res) => {
  const messages = await chatService.listMessages(req.params.conversationId, req.user._id, {
    before: req.query.before,
    limit: req.query.limit,
  });
  res.status(200).json({ messages });
});

// @desc    Mark a conversation as read up to now
// @route   POST /api/chat/conversations/:conversationId/read
// @access  Private (conversation participant)
const markRead = asyncHandler(async (req, res) => {
  await chatService.markRead(req.params.conversationId, req.user._id);
  res.status(200).json({ message: "Marked as read" });
});

// @desc    Get-or-create a 1:1 DM conversation with another user
// @route   POST /api/chat/dm/:userId
// @access  Private
const startDm = asyncHandler(async (req, res) => {
  const conversation = await chatService.getOrCreateDM(req.user._id, req.params.userId);
  res.status(200).json({ conversationId: conversation._id });
});

// @desc    Create a custom sub-group chat within a project
// @route   POST /api/projects/:projectId/chat/groups
// @access  Private (project member)
const createGroup = asyncHandler(async (req, res) => {
  const conversation = await chatService.createGroupConversation({
    projectId: req.params.projectId,
    name: req.body.name,
    memberIds: req.body.memberIds || [],
    createdBy: req.user._id,
  });
  res.status(201).json({ conversation });
});

// @desc    Upload a file/image to attach to a chat message — returns the URL to
//          include in the message:send socket payload (sending is real-time over
//          the socket; this one piece — getting bytes onto disk — still has to be a
//          plain HTTP multipart request).
// @route   POST /api/chat/upload
// @access  Private
const uploadChatFile = asyncHandler(async (req, res) => {
  const url = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
  res.status(201).json({
    url,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
  });
});

module.exports = { listConversations, listMessages, markRead, startDm, uploadChatFile, createGroup };
