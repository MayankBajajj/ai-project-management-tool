const express = require("express");
const validateRequest = require("../middlewares/validateRequest");
const { createTaskValidator } = require("../validators/task.validator");
const { listTasks, createTask } = require("../controllers/taskController");

// Mounted at /api/projects/:projectId/tasks — protect + loadProjectMember already
// ran at the parent projectRoutes level.
const router = express.Router({ mergeParams: true });

router.get("/", listTasks);
router.post("/", createTaskValidator, validateRequest, createTask);

module.exports = router;
