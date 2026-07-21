const { body } = require("express-validator");

const createCommentValidator = [
  body("content").trim().notEmpty().withMessage("Comment cannot be empty"),
  body("parentComment").optional({ checkFalsy: true }).isMongoId().withMessage("Invalid parent comment"),
  body("mentions").optional().isArray().withMessage("Mentions must be an array"),
  body("mentions.*").optional().isMongoId().withMessage("Invalid mentioned user"),
];

const updateCommentValidator = [
  body("content").trim().notEmpty().withMessage("Comment cannot be empty"),
];

module.exports = { createCommentValidator, updateCommentValidator };
