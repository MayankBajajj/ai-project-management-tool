const asyncHandler = require("../utils/asyncHandler");
const projectService = require("../services/project.service");

// @desc    Create a project; creator becomes its Admin (scoped to this project only)
// @route   POST /api/projects
// @access  Private
const createProject = asyncHandler(async (req, res) => {
  const { name, description, deadline } = req.body;
  const project = await projectService.createProject({
    name,
    description,
    deadline,
    createdBy: req.user._id,
  });
  res.status(201).json({ project });
});

// @desc    List every project the logged-in user is a member of
// @route   GET /api/projects/mine
// @access  Private
const listMyProjects = asyncHandler(async (req, res) => {
  const projects = await projectService.listMyProjects(req.user._id);
  res.status(200).json({ projects });
});

// @desc    Get a single project (any member can view)
// @route   GET /api/projects/:projectId
// @access  Private (project member)
const getProject = asyncHandler(async (req, res) => {
  const project = await projectService.getProjectById(req.params.projectId);
  res.status(200).json({ project, myRole: req.projectMember.role });
});

// @desc    Update a project's name/description/deadline
// @route   PUT /api/projects/:projectId
// @access  Private (project admin)
const updateProject = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject(req.params.projectId, req.body);
  res.status(200).json({ project });
});

// @desc    Delete a project and all its members/tasks
// @route   DELETE /api/projects/:projectId
// @access  Private (project admin)
const deleteProject = asyncHandler(async (req, res) => {
  await projectService.deleteProject(req.params.projectId);
  res.status(200).json({ message: "Project deleted" });
});

module.exports = { createProject, listMyProjects, getProject, updateProject, deleteProject };
