const { body, header, cookie, param } = require('express-validator');
const { validatePhoto } = require('.');
const { User, Event, EventParticipant } = require('../models');

let self = {};

self.createEventValidation = [
  body('title')
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Title must be between 2 and 50 characters long'),
  body('description')
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 2, max: 2500 })
    .withMessage('Description must be between 2 and 2500 characters long'),
  body('event_poster').custom(validatePhoto),
  body('location')
    .notEmpty()
    .withMessage('Location is required')
    .isLength({
      min: 2,
      max: 1000,
    })
    .withMessage('Location must be between 2 and 1000 characters long'),
];

self.deleteEventValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const findEvent = await Event.findByPk(val, {
        where: { deletedAt: null },
        transaction: req.transaction,
      });
      if (!findEvent) throw new Error('Cannot find event');
      req.event = findEvent;
      return true;
    }),
];

self.updateEventValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const findEvent = await Event.findByPk(val, {
        transaction: req.transaction,
      });
      if (!findEvent) throw new Error('Cannot find event');
      req.oldEventData = findEvent;
      return true;
    }),
  body('title')
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage('Title must be between 2 and 50 characters long'),
  body('description')
    .optional()
    .isLength({ min: 2, max: 2500 })
    .withMessage('Description must be between 2 and 2500 characters long'),
  body('event_poster').custom((val, { req }) => {
    if (req.file) return validatePhoto(val, { req });
    return true;
  }),
  body('location')
    .optional()
    .isLength({
      min: 2,
      max: 1000,
    })
    .withMessage('Location must be between 2 and 1000 characters long'),
];

self.createEventParticipantValidation = [
  body('event_id')
    .notEmpty()
    .withMessage('Event id is required')
    .bail()
    .isUUID()
    .withMessage('Event id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const userId = req.user.id;
      const uniqueCode = `${val}|${userId}`;

      const findEvent = await Event.findOne({
        where: {
          id: val,
          deletedAt: null,
        },
        transaction: req.transaction,
      });
      if (!findEvent) throw new Error('Event not found');

      const findEventParticipant = await EventParticipant.findOne({
        where: {
          unique_code: uniqueCode,
        },
        transaction: req.transaction,
      });
      if (findEventParticipant)
        throw new Error('You have already joined this event');

      return true;
    }),
];

self.getEventParticipantValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const findEvent = await Event.findOne({
        where: {
          id: val,
          deletedAt: null,
        },
        transaction: req.transaction,
      });
      if (!findEvent) throw new Error('Event not found');
      req.event = findEvent;
      return true;
    }),
];

self.deleteEventParticipantValidation = [
  param('eventId')
    .notEmpty()
    .withMessage('Event id is required')
    .bail()
    .isUUID()
    .withMessage('Event id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const findEvent = await Event.findOne({
        where: {
          id: val,
          deletedAt: null,
        },
        transaction: req.transaction,
      });
      if (!findEvent) throw new Error('Event not found');

      req.event = findEvent;
      return true;
    }),
  param('userId')
    .notEmpty()
    .withMessage('User id is required')
    .bail()
    .isUUID()
    .withMessage('User id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const currentEvent = req.event;
      if (!currentEvent) return true

      const findUser = await User.findOne({
        where: {
          id: val,
          deletedAt: null,
        },
        transaction: req.transaction,
      })
      if (!findUser) throw new Error('User not found');

      const findEventParticipant = await EventParticipant.findOne({
        where: {
          user_id: val,
          event_id: currentEvent.id,
        },
        transaction: req.transaction,
      });
      if (!findEventParticipant) throw new Error('You are not in this event');

      req.eventParticipant = findEventParticipant;
      return true;
    }),
];

self.updateEventParticipantValidation = [
  param('eventId')
    .notEmpty()
    .withMessage('Event id is required')
    .bail()
    .isUUID()
    .withMessage('Event id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const findEvent = await Event.findOne({
        where: {
          id: val,
          deletedAt: null,
        },
        transaction: req.transaction,
      });
      if (!findEvent) throw new Error('Event not found');

      req.event = findEvent;
      return true;
    }),
  param('userId')
    .notEmpty()
    .withMessage('User id is required')
    .bail()
    .isUUID()
    .withMessage('User id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const currentEvent = req.event;
      if (!currentEvent) return true

      const findUser = await User.findOne({
        where: {
          id: val,
          deletedAt: null,
        },
        transaction: req.transaction,
      })
      if (!findUser) throw new Error('User not found');

      const findEventParticipant = await EventParticipant.findOne({
        where: {
          user_id: val,
          event_id: currentEvent.id,
        },
        transaction: req.transaction,
      });
      if (!findEventParticipant) throw new Error('You are not in this event');

      req.eventParticipant = findEventParticipant;
      return true;
    }),
  body('presence')
    .notEmpty()
    .withMessage('Presence is required')
    .bail()
    .isBoolean()
    .withMessage('Presence must be boolean'),
];

module.exports = self;
