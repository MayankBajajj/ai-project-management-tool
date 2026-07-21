const express = require("express");
const validateRequest = require("../middlewares/validateRequest");
const { authorize } = require("../middlewares/loadProjectMember");
const { addMemberValidator, changeRoleValidator } = require("../validators/member.validator");
const { ROLES } = require("../constants/roles");
const {
  listMembers,
  addMember,
  changeRole,
  removeMember,
} = require("../controllers/memberController");

// Mounted at /api/projects/:projectId/members — protect + loadProjectMember already
// ran at the parent projectRoutes level, so req.projectMember is available here.
const router = express.Router({ mergeParams: true });

router.get("/", listMembers);
router.post(
  "/",
  authorize(ROLES.ADMIN, ROLES.MANAGER),
  addMemberValidator,
  validateRequest,
  addMember
);
router.put(
  "/:memberId",
  authorize(ROLES.ADMIN),
  changeRoleValidator,
  validateRequest,
  changeRole
);
router.delete("/:memberId", authorize(ROLES.ADMIN, ROLES.MANAGER), removeMember);

module.exports = router;
