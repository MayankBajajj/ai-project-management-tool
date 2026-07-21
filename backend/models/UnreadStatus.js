const mongoose = require("mongoose");

// One row per (conversation, user) — "unread count" is computed on demand as
// messages in that conversation newer than lastReadAt and not sent by the user
// themself, rather than maintaining a counter that has to be incremented on every
// send for every participant.
const UnreadStatusSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    lastReadAt: { type: Date, default: () => new Date(0) },
  },
  { timestamps: true }
);

UnreadStatusSchema.index({ conversationId: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("UnreadStatus", UnreadStatusSchema);
