const ProjectFile = require("../models/ProjectFile");
const ProjectMember = require("../models/ProjectMember");
const ApiError = require("../utils/ApiError");
const { ROLES } = require("../constants/roles");
const { NOTIFICATION_TYPES } = require("../constants/notificationTypes");
const { notifyMany } = require("./notification.service");

const POPULATE = "name email avatarUrl";

const listForProject = (projectId) =>
  ProjectFile.find({ projectId }).sort({ createdAt: -1 }).populate("uploadedBy", POPULATE);

const uploadFile = async ({ projectId, url, originalName, mimeType, size, uploadedBy }) => {
  const file = await ProjectFile.create({ projectId, url, originalName, mimeType, size, uploadedBy });
  await file.populate("uploadedBy", POPULATE);

  const members = await ProjectMember.find({ projectId }).select("userId");
  await notifyMany(
    members.map((m) => m.userId),
    {
      actor: uploadedBy,
      type: NOTIFICATION_TYPES.FILE_UPLOADED,
      message: `uploaded "${originalName}" to the project`,
      link: `/projects/${projectId}/files`,
      projectId,
    }
  );

  return file;
};

// Uploader can remove their own file; admins/managers can remove anyone's (moderation).
const deleteFile = async ({ fileId, projectId, userId, role }) => {
  const file = await ProjectFile.findOne({ _id: fileId, projectId });
  if (!file) {
    throw new ApiError(404, "File not found");
  }
  const canModerate = role === ROLES.ADMIN || role === ROLES.MANAGER;
  if (!canModerate && String(file.uploadedBy) !== String(userId)) {
    throw new ApiError(403, "You can only delete files you uploaded");
  }
  await file.deleteOne();
};

module.exports = { listForProject, uploadFile, deleteFile };
