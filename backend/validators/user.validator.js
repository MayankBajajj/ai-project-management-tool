const { body } = require("express-validator");

const updateProfileValidator = [
  body("name").optional({ checkFalsy: true }).trim().notEmpty().withMessage("Name cannot be empty"),
  body("email")
    .optional({ checkFalsy: true })
    .isEmail()
    .withMessage("A valid email is required")
    .normalizeEmail(),
  body("password")
    .optional({ checkFalsy: true })
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
];

module.exports = { updateProfileValidator };
