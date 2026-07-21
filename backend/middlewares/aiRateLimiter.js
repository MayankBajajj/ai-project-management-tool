const rateLimit = require("express-rate-limit");

// Per-user, not per-IP — several teammates behind the same NAT/office network
// shouldn't share one bucket. Must run after `protect` so req.user exists.
const aiRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: { message: "Too many AI requests — please wait a few minutes and try again." },
});

module.exports = aiRateLimiter;
