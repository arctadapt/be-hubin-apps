const { body, param } = require('express-validator');
const { Announcement, User } = require('../models');
const { validatePhoto } = require('./index');

let self = {};

self.createAnnouncementValidation = [
  body('title')
    .notEmpty()
    .withMessage('Title is required')
    .isString()
    .isLength({ min: 2, max: 100 })
    .withMessage('Title must be between 2 and 100 characters'),
  body('description')
    .notEmpty()
    .withMessage('Description is required')
    .isString()
    .isLength({ min: 10, max: 500 })
    .withMessage('Description must be between 10 and 500 characters'),
  body('image_path')
  .custom(validatePhoto)
]

self.updateAnnouncementValidation = [
  param("id")
    .notEmpty()
    .withMessage("Announcement ID is required")
    .isUUID()
    .custom(async (val, { req }) => {
      const announcement = await Announcement.findByPk(val, {
        transaction: req.transaction,
      });
      if (!announcement) throw new Error("Announcement not found");
      req.announcement = announcement;
      return true;
    }),
  body("title")
    .optional()
    .isString()
    .isLength({ min: 2, max: 100 })
    .withMessage("Title must be between 2 and 100 characters"),
  body("description")
    .optional()
    .isString()
    .isLength({ min: 10, max: 500 })
    .withMessage("Description must be between 10 and 500 characters"),
  body("image_path").optional().custom(validatePhoto),
];

self.deleteAnnouncementValidation = [
  param('id')
    .notEmpty()
    .withMessage('Announcement ID is required')
    .isUUID()
    .custom(async (val, { req }) => {
      const announcement = await Announcement.findByPk(val, {
        transaction: req.transaction,
      });
      if (!announcement) throw new Error('Announcement not found');
      req.announcement = announcement;
      return true;
    }),
]

module.exports = self;