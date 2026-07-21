const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const upload = require("../middlewares/uploadMiddleware");
const {
  listConversations,
  listMessages,
  markRead,
  startDm,
  uploadChatFile,
} = require("../controllers/chatController");

const router = express.Router();

router.use(protect);

router.get("/conversations", listConversations);
router.get("/conversations/:conversationId/messages", listMessages);
router.post("/conversations/:conversationId/read", markRead);
router.post("/dm/:userId", startDm);
router.post("/upload", upload.single("file"), uploadChatFile);

module.exports = router;
