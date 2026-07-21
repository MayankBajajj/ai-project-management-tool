const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const validateRequest = require("../middlewares/validateRequest");
const { registerValidator, loginValidator } = require("../validators/auth.validator");
const { register, login, logout, getMe } = require("../controllers/authController");

const router = express.Router();

router.post("/register", registerValidator, validateRequest, register);
router.post("/login", loginValidator, validateRequest, login);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);

module.exports = router;
