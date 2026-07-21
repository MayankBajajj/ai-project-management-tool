const { body } = require("express-validator");

const chatValidator = [
  body("message").trim().notEmpty().withMessage("Message is required").isLength({ max: 4000 }).withMessage("Message is too long (max 4000 characters)"),
  body("projectId").optional({ checkFalsy: true }).isMongoId().withMessage("Invalid project id"),
];

module.exports = { chatValidator };
