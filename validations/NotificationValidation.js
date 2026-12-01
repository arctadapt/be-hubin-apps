const { param, query } = require('express-validator');

let self = {};

self.getNotificationsValidation = [
  query('is_read')
    .optional()
    .isBoolean()
    .withMessage('is_read must be a boolean'),
];

self.notificationIdValidation = [
  param('id')
    .notEmpty()
    .withMessage('Notification ID is required')
    .bail()
    .isUUID()
    .withMessage('Notification ID must be valid UUID'),
];

module.exports = self;
