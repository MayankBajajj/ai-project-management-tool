const mongoose = require("mongoose");

const ProjectFileSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    url: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, default: "" },
    size: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

ProjectFileSchema.index({ projectId: 1, createdAt: -1 });

module.exports = mongoose.model("ProjectFile", ProjectFileSchema);
