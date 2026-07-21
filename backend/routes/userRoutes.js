const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const validateRequest = require("../middlewares/validateRequest");
const { updateProfileValidator } = require("../validators/user.validator");
const upload = require("../middlewares/uploadMiddleware");
const {
  updateProfile,
  uploadAvatar,
  searchUsers,
} = require("../controllers/userController");

const router = express.Router();

router.put("/profile", protect, updateProfileValidator, validateRequest, updateProfile);
router.post("/avatar", protect, upload.single("image"), uploadAvatar);
router.get("/search", protect, searchUsers);

module.exports = router;
