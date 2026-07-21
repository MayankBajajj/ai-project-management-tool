const mongoose = require("mongoose");

const ConversationSchema = new mongoose.Schema(
  {
    // "project" — the one automatic, all-hands group chat every project gets.
    // "group"   — a custom sub-group within a project, explicit member list.
    // "dm"      — exactly 2 participants, restricted (at the UI/query level) to
    //             people who share at least one project.
    type: { type: String, enum: ["project", "group", "dm"], required: true },
    // Set for "project" and "group" — which project this chat belongs to.
    // Deliberately no `default` here: the unique index below only excludes
    // documents where the field is truly absent, not ones explicitly set to null —
    // a `default: null` would make every "dm" conversation collide on this index
    // the moment a second one existed. Same reasoning for dmKey.
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    // Set for "group" (the chosen subset) and "dm" (always exactly 2).
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // Set for "group" only — the custom sub-group's display name.
    name: { type: String, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // Canonical "userIdA:userIdB" (sorted) so a DM between two people can never be
    // created twice — enforced by the unique index below.
    dmKey: { type: String },
    lastMessage: {
      content: String,
      sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      createdAt: Date,
    },
  },
  { timestamps: true }
);

// Only the single auto-created "project" chat is unique per project — a project can
// have any number of "group" conversations, so the uniqueness constraint is scoped
// with a partial filter rather than applying to every document with a projectId.
ConversationSchema.index(
  { projectId: 1 },
  { unique: true, partialFilterExpression: { type: "project" } }
);
ConversationSchema.index({ dmKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Conversation", ConversationSchema);
