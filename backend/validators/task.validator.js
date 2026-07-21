const { body } = require("express-validator");
const { ALL_TASK_STATUSES, ALL_TASK_PRIORITIES } = require("../constants/taskEnums");

const createTaskValidator = [
  body("title").trim().notEmpty().withMessage("Task title is required"),
  body("description").optional({ checkFalsy: true }).trim(),
  body("priority")
    .optional({ checkFalsy: true })
    .isIn(ALL_TASK_PRIORITIES)
    .withMessage("Invalid priority"),
  body("dueDate")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Due date must be a valid date"),
  body("assignedTo").optional({ checkFalsy: true }).isMongoId().withMessage("Invalid assignee"),
  body("labels").optional().isArray().withMessage("Labels must be an array"),
  body("labels.*").optional().isString().trim(),
  body("estimatedTime")
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage("Estimated time must be a positive number"),
];

const updateTaskValidator = [
  body("title").optional().trim().notEmpty().withMessage("Task title cannot be empty"),
  body("description").optional({ checkFalsy: true }).trim(),
  body("priority")
    .optional({ checkFalsy: true })
    .isIn(ALL_TASK_PRIORITIES)
    .withMessage("Invalid priority"),
  body("dueDate")
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage("Due date must be a valid date"),
  body("assignedTo")
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage("Invalid assignee"),
  body("labels").optional().isArray().withMessage("Labels must be an array"),
  body("labels.*").optional().isString().trim(),
  body("estimatedTime")
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage("Estimated time must be a positive number"),
];

const updateStatusValidator = [
  body("status").isIn(ALL_TASK_STATUSES).withMessage("Invalid status"),
  body("order").optional().isInt({ min: 0 }).withMessage("Order must be a non-negative integer"),
];

const addSubtaskValidator = [
  body("title").trim().notEmpty().withMessage("Subtask title is required"),
];

module.exports = {
  createTaskValidator,
  updateTaskValidator,
  updateStatusValidator,
  addSubtaskValidator,
};
