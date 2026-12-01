const express = require('express');
const router = express.Router();
const UserController = require('../controllers/UserController');
const {
  createHubinValidation,
  createUserCompanyValidation,
  updateCompanyValidation,
  deleteUserValidation,
  getUsersValidation,
  activateUserValidation,
  deleteUserActivityValidation,
} = require('../validations/UserValidation');
const { validatePayload } = require('../validations');
const { authenticate, authorize } = require('../middlewares/AuthMiddleware');
const dbTransaction = require('../middlewares/DBTransactionMiddleware');
const { upload } = require('../middlewares/UploadFileMiddleware');

router.post(
  '/hubin',
  authenticate,
  authorize(['Admin']),
  dbTransaction,
  createHubinValidation,
  validatePayload,
  UserController.createHubin
);
router.post(
  '/company',
  authenticate,
  authorize(['Admin']),
  upload.single('company_logo'),
  dbTransaction,
  createUserCompanyValidation,
  validatePayload,
  UserController.createUserCompany
);
router.put(
  '/company/:id',
  authenticate,
  authorize(['Admin']),
  upload.single('company_logo'),
  dbTransaction,
  updateCompanyValidation,
  validatePayload,
  UserController.updateCompany
);
router.get(
  '/',
  authenticate,
  authorize(['Admin', 'Hubin']),
  getUsersValidation,
  validatePayload,
  UserController.getUsers
);
router.put(
  '/:id/activate',
  authenticate,
  authorize(['Admin']),
  dbTransaction,
  activateUserValidation,
  validatePayload,
  UserController.activateUser
);
router.delete(
  '/:id',
  authenticate,
  authorize(['Admin']),
  dbTransaction,
  deleteUserValidation,
  validatePayload,
  UserController.deleteUser
);
router.get(
  '/activities/:id',
  authenticate,
  authorize(['Admin']),
  dbTransaction,
  UserController.getUserActivities
)
router.delete(
  '/activity/:id',
  authenticate,
  authorize(['Admin']),
  dbTransaction,
  deleteUserActivityValidation,
  validatePayload,
  UserController.deleteUserActivity
);

module.exports = router;
