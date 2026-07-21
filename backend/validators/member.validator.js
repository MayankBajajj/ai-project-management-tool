const { body } = require("express-validator");
const { ALL_ROLES } = require("../constants/roles");

const addMemberValidator = [
  body("userId").notEmpty().withMessage("userId is required"),
  body("role").optional().isIn(ALL_ROLES).withMessage("Invalid role"),
];

const changeRoleValidator = [
  body("role").isIn(ALL_ROLES).withMessage("Invalid role"),
];

module.exports = { addMemberValidator, changeRoleValidator };
