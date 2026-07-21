const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const validateRequest = require("../middlewares/validateRequest");
const aiRateLimiter = require("../middlewares/aiRateLimiter");
const { chatValidator } = require("../validators/ai.validator");
const { chat, getHistory, myPriorities } = require("../controllers/aiController");

const router = express.Router();

router.use(protect, aiRateLimiter);

router.post("/chat", chatValidator, validateRequest, chat);
router.get("/chat/history", getHistory);
router.get("/my-priorities", myPriorities);

module.exports = router;
