const { body, param, query } = require('express-validator');
const { User, Company, UserActivity } = require('../models');
const { validatePhoto } = require('.');

let self = {};

self.createHubinValidation = [
  body('username')
    .notEmpty()
    .withMessage('username is required')
    .bail()
    .isLength({ min: 4 })
    .withMessage('username must be at least 4 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('username must be at most 20 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const userByUsername = await User.findOne({
        where: { username: val },
        transaction: req.transaction
      })
      if (userByUsername) throw new Error('Username already exists');
      return true;
    }),
  body('first_name')
    .notEmpty()
    .withMessage('first name is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('first name must be at least 2 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('first name must be at most 20 characters long')
    .bail(),
  body('last_name')
    .notEmpty()
    .withMessage('last name is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('last name must be at least 2 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('last name must be at most 20 characters long')
    .bail(),
  body('email')
    .notEmpty()
    .withMessage('email is required')
    .bail()
    .isEmail()
    .withMessage('email must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const userByEmail = await User.findOne({
        where: { email: val },
        transaction: req.transaction
      })
      if (userByEmail) throw new Error('Email already exists');
      return true;
    }),
  body('phone')
    .notEmpty()
    .withMessage('phone is required')
    .bail()
    .isMobilePhone()
    .withMessage('phone must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const userByPhone = await User.findOne({
        where: { phone: val },
        transaction: req.transaction
      })
      if (userByPhone) throw new Error('Phone already exists');
      return true;
    }),
  body('password')
    .notEmpty()
    .withMessage('password is required')
    .bail()
    .isLength({ min: 6 })
    .withMessage('password must be at least 6 characters long')
    .bail(),
];

self.createUserCompanyValidation = [
  body('username')
    .notEmpty()
    .withMessage('username is required')
    .bail()
    .isLength({ min: 4 })
    .withMessage('username must be at least 4 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('username must be at most 20 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const userByUsername = await User.findOne({
        where: { username: val },
        transaction: req.transaction,
      });
      if (userByUsername) throw new Error('Username already exists');
      return true;
    }),
  body('first_name')
    .notEmpty()
    .withMessage('first name is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('first name must be at least 2 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('first name must be at most 20 characters long')
    .bail(),
  body('last_name')
    .notEmpty()
    .withMessage('last name is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('last name must be at least 2 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('last name must be at most 20 characters long')
    .bail(),
  body('email')
    .notEmpty()
    .withMessage('email is required')
    .bail()
    .isEmail()
    .withMessage('email must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const userByEmail = await User.findOne({
        where: { email: val },
        transaction: req.transaction,
      });
      if (userByEmail) throw new Error('Email already exists');
      return true;
    }),
  body('phone')
    .notEmpty()
    .withMessage('phone is required')
    .bail()
    .isMobilePhone()
    .withMessage('phone must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const userByPhone = await User.findOne({
        where: { phone: val },
        transaction: req.transaction,
      });
      if (userByPhone) throw new Error('Phone already exists');
      return true;
    }),
  body('password')
    .notEmpty()
    .withMessage('password is required')
    .bail()
    .isLength({ min: 6 })
    .withMessage('password must be at least 6 characters long')
    .bail(),
  body('company_name')
    .notEmpty()
    .withMessage('company name is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('company name must be at least 2 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('company name must be at most 20 characters long')
    .bail(),
  body('company_logo').custom(validatePhoto),
  body('description')
    .notEmpty()
    .withMessage('description is required')
    .bail()
    .isLength({ min: 10 })
    .withMessage('description must be at least 10 characters long')
    .bail()
    .isLength({ max: 200 })
    .withMessage('description must be at most 200 characters long'),
  body('location')
    .notEmpty()
    .withMessage('location is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('location must be at least 2 characters long')
    .bail()
    .isLength({ max: 200 })
    .withMessage('location must be at most 200 characters long')
];

self.updateCompanyValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const findCompany = await Company.findByPk(val, {
        transaction: req.transaction,
      });
      if (!findCompany) throw new Error('Cannot find company');
      req.oldCompanyData = findCompany;
      return true;
    }),
  body('company_name')
    .optional()
    .notEmpty()
    .withMessage('company name is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('company name must be at least 2 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('company name must be at most 20 characters long')
    .bail(),
  body('company_logo')
    .optional()
    .bail()
    .custom((val, { req }) => {
      if (!req.file) return true;
      validatePhoto(val, { req });
    }),
  body('description')
    .optional()
    .notEmpty()
    .withMessage('description is required')
    .bail()
    .isLength({ min: 10 })
    .withMessage('description must be at least 10 characters long')
    .bail()
    .isLength({ max: 200 })
    .withMessage('description must be at most 200 characters long'),
  body('location')
    .optional()
    .notEmpty()
    .withMessage('location is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('location must be at least 2 characters long')
    .bail()
    .isLength({ max: 200 })
    .withMessage('location must be at most 200 characters long'),
];

self.deleteUserValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const findUser = await User.findByPk(val, {
        transaction: req.transaction,
      });
      if (!findUser) throw new Error('Cannot find user');
      return true;
    }), 
]

self.getUsersValidation = [
  query('status')
    .optional()
    .isIn(['active', 'deleted', 'all'])
    .withMessage("status must be 'active', 'deleted', or 'all'"),
];

self.activateUserValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const targetUser = await User.findByPk(val, {
        transaction: req.transaction,
      });
      if (!targetUser) throw new Error('Cannot find user');
      if (!targetUser.deletedAt) throw new Error('User is already active');

      req.targetUser = targetUser;
      return true;
    }),
];

self.deleteUserActivityValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const findUserActivity = await UserActivity.findByPk(val, {
        transaction: req.transaction,
      });
      if (!findUserActivity) throw new Error('Cannot find user activity');
      return true;
    })
    , 
]

module.exports = self;
