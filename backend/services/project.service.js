const mongoose = require("mongoose");
const Project = require("../models/Project");
const ProjectMember = require("../models/ProjectMember");
const Task = require("../models/Task");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const UnreadStatus = require("../models/UnreadStatus");
const ApiError = require("../utils/ApiError");
const { ROLES } = require("../constants/roles");

// Creates a project and, in the same transaction, makes the creator its Admin and
// sets up the project's group chat. Admin status is scoped to this project only
// (ProjectMember.role), never global.
const createProject = async ({ name, description, deadline, createdBy }) => {
  const session = await mongoose.startSession();
  try {
    let project;
    await session.withTransaction(async () => {
      const [createdProject] = await Project.create(
        [{ name, description, deadline, createdBy }],
        { session }
      );
      await ProjectMember.create(
        [
          {
            projectId: createdProject._id,
            userId: createdBy,
            role: ROLES.ADMIN,
            invitedBy: createdBy,
          },
        ],
        { session }
      );
      await Conversation.create([{ type: "project", projectId: createdProject._id }], { session });
      project = createdProject;
    });
    return project;
  } finally {
    session.endSession();
  }
};

// All projects the user belongs to (as any role), not just ones they created.
const listMyProjects = async (userId) => {
  const memberships = await ProjectMember.find({ userId }).select("projectId role");
  const projectIds = memberships.map((m) => m.projectId);
  const projects = await Project.find({ _id: { $in: projectIds }, archived: false }).sort({
    createdAt: -1,
  });

  const roleByProjectId = new Map(memberships.map((m) => [String(m.projectId), m.role]));
  return projects.map((project) => ({
    ...project.toObject(),
    myRole: roleByProjectId.get(String(project._id)),
  }));
};

const getProjectById = async (projectId) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, "Project not found");
  }
  return project;
};

const updateProject = async (projectId, updates) => {
  const project = await getProjectById(projectId);
  project.name = updates.name ?? project.name;
  project.description = updates.description ?? project.description;
  project.deadline = updates.deadline ?? project.deadline;
  return project.save();
};

const deleteProject = async (projectId) => {
  // Deliberately outside the transaction below: Message/UnreadStatus deletion is
  // keyed off the conversation id, which we need to look up first, and losing chat
  // history on a failed transaction retry is an acceptable trade-off for not having
  // to fetch-then-delete inside the transaction session.
  const conversation = await Conversation.findOne({ projectId });
  if (conversation) {
    await Message.deleteMany({ conversationId: conversation._id });
    await UnreadStatus.deleteMany({ conversationId: conversation._id });
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Task.deleteMany({ projectId }, { session });
      await ProjectMember.deleteMany({ projectId }, { session });
      await Conversation.deleteOne({ projectId }, { session });
      await Project.findByIdAndDelete(projectId, { session });
    });
  } finally {
    session.endSession();
  }
};

module.exports = {
  createProject,
  listMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
