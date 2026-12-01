const { User, Company } = require('../models');
const { body, header, cookie, param } = require("express-validator");
const { validatePhoto } = require('./index');

let self = {}

self.getCompanyValidation = [
    param('id')
    .notEmpty()
    .withMessage('ID is required')
    .isUUID()
    .withMessage('ID must be a valid UUID')
    .custom(async (val, { req }) => {
        const company = await User.findOne({ where: { id: val }, transaction: req.transaction });
        if (!company) throw new Error('Company not found');
        return true;
    })
]

self.updateCompanyProfileValidation = [
  body('company_name')
    .optional()
    .isString()
    .withMessage("Company name must be a string")
    .isLength({ min: 2, max: 50 })
    .withMessage("Company name must be between 2 and 50 characters"),
  body('company_logo')
    .optional()
    .custom(validatePhoto),
  body('description')
    .optional()
    .isString()
    .withMessage("Description must be a string")
    .isLength({ min: 10, max: 200 })
    .withMessage("Description must be between 10 and 200 characters"),
  body('location')
    .optional()
    .isString()
    .withMessage("Location must be a string")
    .isLength({ min: 2, max: 200 })
    .withMessage("Location must be between 2 and 200 characters"),
  param('id')
    .notEmpty()
    .withMessage("Company ID is required")
    .isUUID()
    .withMessage("Company ID must be a valid UUID")
    .custom(async (val, { req }) => {
      const company = await Company.findOne({ where: { id: val }, transaction: req.transaction });
      if (!company) throw new Error('Company not found');
      if (company.user_id !== req.user.id) throw new Error('Unauthorized access');

      req.company = company;
      return true;
    })
];


module.exports = self;