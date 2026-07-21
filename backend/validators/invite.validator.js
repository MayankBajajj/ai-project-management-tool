const { body } = require("express-validator");
const { ALL_ROLES } = require("../constants/roles");

const createInviteValidator = [
  body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("role").optional({ checkFalsy: true }).isIn(ALL_ROLES).withMessage("Invalid role"),
];

module.exports = { createInviteValidator };
