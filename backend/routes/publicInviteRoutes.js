const express = require("express");
const { getInvite } = require("../controllers/inviteController");

const router = express.Router();

router.get("/:token", getInvite);

module.exports = router;
