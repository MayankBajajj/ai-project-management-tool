const asyncHandler = require("../utils/asyncHandler");
const projectFileService = require("../services/projectFile.service");

// @desc    List all files uploaded to a project
// @route   GET /api/projects/:projectId/files
// @access  Private (project member)
const listFiles = asyncHandler(async (req, res) => {
  const files = await projectFileService.listForProject(req.params.projectId);
  res.status(200).json({ files });
});

// @desc    Upload a file to a project
// @route   POST /api/projects/:projectId/files
// @access  Private (project member)
const uploadFile = asyncHandler(async (req, res) => {
  const url = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
  const file = await projectFileService.uploadFile({
    projectId: req.params.projectId,
    url,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploadedBy: req.user._id,
  });
  res.status(201).json({ file });
});

// @desc    Delete a project file (uploader, or project admin/manager)
// @route   DELETE /api/projects/:projectId/files/:fileId
// @access  Private (project member)
const deleteFile = asyncHandler(async (req, res) => {
  await projectFileService.deleteFile({
    fileId: req.params.fileId,
    projectId: req.params.projectId,
    userId: req.user._id,
    role: req.projectMember.role,
  });
  res.status(200).json({ message: "File deleted" });
});

module.exports = { listFiles, uploadFile, deleteFile };
