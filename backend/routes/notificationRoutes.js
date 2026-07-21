const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const {
  listNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
} = require("../controllers/notificationController");

const router = express.Router();

router.use(protect);

router.get("/", listNotifications);
router.get("/unread-count", getUnreadCount);
router.post("/read-all", markAllRead);
router.post("/:notificationId/read", markRead);

module.exports = router;
