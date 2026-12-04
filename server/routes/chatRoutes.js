const express = require("express");
const { chat } = require("../controllers/chatController");
const { optionalAuth } = require("../middleware/auth");

const router = express.Router();

// guests can chat, logged-in users get personal answers
router.post("/", optionalAuth, chat);

module.exports = router;
