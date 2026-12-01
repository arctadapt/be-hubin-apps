const express = require('express');
const router = express.Router();
const AnnouncementController = require('../controllers/AnnouncementController');
const dbTransaction = require("../middlewares/DBTransactionMiddleware");
const { authenticate, authorize } = require('../middlewares/AuthMiddleware');
const { upload } = require('../middlewares/UploadFileMiddleware');
const { validatePayload } = require("../validations");
const { createAnnouncementValidation, updateAnnouncementValidation, deleteAnnouncementValidation } = require('../validations/AnnouncementValidation');


router.post(
  '/',
  authenticate,
  authorize(['Admin']),
  upload.single('image_path'),
  dbTransaction,
  createAnnouncementValidation,
  validatePayload,
  AnnouncementController.storeAnnouncement
)

router.get(
  '/',
  authenticate,
  authorize(['Admin', 'Alumni']),
  AnnouncementController.getAllAnnouncements
)

router.get(
  '/:id',
  authenticate,
  authorize(['Admin', 'Alumni']),
  AnnouncementController.getAnnouncementById
)

router.put(
  '/:id',
  authenticate,
  authorize(['Admin']),
  upload.single('image_path'),
  dbTransaction,
  updateAnnouncementValidation,
  validatePayload,
  AnnouncementController.updateAnnouncement
)

router.delete(
  '/:id',
  authenticate,
  authorize(['Admin']),
  dbTransaction,
  deleteAnnouncementValidation,
  validatePayload,
  AnnouncementController.deleteAnnouncement
)

module.exports = router;