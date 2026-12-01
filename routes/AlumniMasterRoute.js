const express = require('express');
const router = express.Router();
const AlumniMasterController = require('../controllers/AlumniMasterController');
const {
  getAlumniListValidation,
  alumniIdValidation,
  createAlumniValidation,
  updateAlumniValidation,
  deleteAlumniValidation,
} = require('../validations/AlumniMasterValidation');
const { validatePayload } = require('../validations');
const { authenticate, authorize } = require('../middlewares/AuthMiddleware');
const dbTransaction = require('../middlewares/DBTransactionMiddleware');

// Master data alumni (data induk dari sekolah), terpisah dari profil alumni di /alumni
router.get(
  '/',
  authenticate,
  authorize(['Admin', 'Hubin']),
  getAlumniListValidation,
  validatePayload,
  AlumniMasterController.getAlumniList
);

router.get(
  '/:id',
  authenticate,
  authorize(['Admin', 'Hubin']),
  alumniIdValidation,
  validatePayload,
  AlumniMasterController.getAlumniById
);

router.post(
  '/',
  authenticate,
  authorize(['Admin', 'Hubin']),
  dbTransaction,
  createAlumniValidation,
  validatePayload,
  AlumniMasterController.createAlumni
);

router.put(
  '/:id',
  authenticate,
  authorize(['Admin', 'Hubin']),
  dbTransaction,
  updateAlumniValidation,
  validatePayload,
  AlumniMasterController.updateAlumni
);

router.delete(
  '/:id',
  authenticate,
  authorize(['Admin', 'Hubin']),
  dbTransaction,
  deleteAlumniValidation,
  validatePayload,
  AlumniMasterController.deleteAlumni
);

module.exports = router;
