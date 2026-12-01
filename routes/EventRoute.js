const express = require('express');
const router = express.Router();
const EventController = require('../controllers/EventController');
const { authenticate, authorize } = require('../middlewares/AuthMiddleware');
const { upload } = require('../middlewares/UploadFileMiddleware');
const { validatePayload } = require('../validations');
const {
  createEventValidation,
  deleteEventValidation,
  updateEventValidation,
  createEventParticipantValidation,
  getEventParticipantValidation,
  deleteEventParticipantValidation,
  updateEventParticipantValidation,
} = require('../validations/EventValidation');
const dbTransaction = require('../middlewares/DBTransactionMiddleware');

router.post(
  '/',
  authenticate,
  authorize(['Hubin']),
  upload.single('event_poster'),
  dbTransaction,
  createEventValidation,
  validatePayload,
  EventController.createEvent
);
router.get(
  '/',
  authenticate,
  authorize(['Hubin', 'Alumni']),
  EventController.getAllEvents
);
router.delete(
  '/:id',
  authenticate,
  authorize(['Hubin']),
  dbTransaction,
  deleteEventValidation,
  validatePayload,
  EventController.softDeleteEvent
);
router.put(
  '/:id',
  authenticate,
  authorize(['Hubin']),
  upload.single('event_poster'),
  dbTransaction,
  updateEventValidation,
  validatePayload,
  EventController.updateEvent
);
router.post(
  '/participant',
  authenticate,
  authorize(['Alumni']),
  dbTransaction,
  createEventParticipantValidation,
  validatePayload,
  EventController.createEventParticipant
);
router.get(
  '/:id/participant',
  authenticate,
  authorize(['Hubin']),
  dbTransaction,
  getEventParticipantValidation,
  validatePayload,
  EventController.getEventParticipants
);
router.get(
  '/participated',
  authenticate,
  authorize(['Alumni']),
  dbTransaction,
  EventController.getUserParticipatedEvents
);
router.delete(
  '/:eventId/participant/:userId',
  authenticate,
  authorize(['Hubin']),
  dbTransaction,
  deleteEventParticipantValidation,
  validatePayload,
  EventController.deleteEventParticipant
);
router.put(
  '/:eventId/participant/:userId',
  authenticate,
  authorize(['Hubin']),
  dbTransaction,
  updateEventParticipantValidation,
  validatePayload,
  EventController.updateEventParticipant
);

module.exports = router;
