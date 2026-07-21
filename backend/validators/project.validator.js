const { body } = require("express-validator");

const createProjectValidator = [
  body("name").trim().notEmpty().withMessage("Project name is required"),
  body("description").optional().trim(),
  body("deadline")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Deadline must be a valid date"),
];

const updateProjectValidator = [
  body("name").optional().trim().notEmpty().withMessage("Project name cannot be empty"),
  body("description").optional().trim(),
  body("deadline")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Deadline must be a valid date"),
];

module.exports = { createProjectValidator, updateProjectValidator };
