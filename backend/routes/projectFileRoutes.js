const express = require("express");
const upload = require("../middlewares/uploadMiddleware");
const { listFiles, uploadFile, deleteFile } = require("../controllers/projectFileController");

// Mounted at /api/projects/:projectId/files — protect + loadProjectMember already
// ran at the parent projectRoutes level.
const router = express.Router({ mergeParams: true });

router.get("/", listFiles);
router.post("/", upload.single("file"), uploadFile);
router.delete("/:fileId", deleteFile);

module.exports = router;
