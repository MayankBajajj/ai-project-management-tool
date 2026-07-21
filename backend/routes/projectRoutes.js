const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const { loadProjectMember, authorize } = require("../middlewares/loadProjectMember");
const validateRequest = require("../middlewares/validateRequest");
const {
  createProjectValidator,
  updateProjectValidator,
} = require("../validators/project.validator");
const { ROLES } = require("../constants/roles");
const { createInviteValidator } = require("../validators/invite.validator");
const {
  createProject,
  listMyProjects,
  getProject,
  updateProject,
  deleteProject,
} = require("../controllers/projectController");
const { createInvite } = require("../controllers/memberController");
const { createGroup } = require("../controllers/chatController");
const memberRoutes = require("./memberRoutes");
const projectTaskRoutes = require("./projectTaskRoutes");
const projectFileRoutes = require("./projectFileRoutes");

const router = express.Router();

router.use(protect);

router.post("/", createProjectValidator, validateRequest, createProject);
router.get("/mine", listMyProjects);
router.get("/:projectId", loadProjectMember, getProject);
router.put(
  "/:projectId",
  loadProjectMember,
  authorize(ROLES.ADMIN),
  updateProjectValidator,
  validateRequest,
  updateProject
);
router.delete("/:projectId", loadProjectMember, authorize(ROLES.ADMIN), deleteProject);

router.use("/:projectId/members", loadProjectMember, memberRoutes);
router.use("/:projectId/tasks", loadProjectMember, projectTaskRoutes);
router.use("/:projectId/files", loadProjectMember, projectFileRoutes);
router.post(
  "/:projectId/invites",
  loadProjectMember,
  authorize(ROLES.ADMIN, ROLES.MANAGER),
  createInviteValidator,
  validateRequest,
  createInvite
);
router.post("/:projectId/chat/groups", loadProjectMember, createGroup);

module.exports = router;
