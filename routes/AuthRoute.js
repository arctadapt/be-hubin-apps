const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const {
  loginValidation,
  profileUpdateValidation,
  registerValidation,
  uploadExcelValidation,
  createAlumniValidation,
  deleteAlumniValidation,
  forgotPasswordValidation,
  verifyOtpValidation,
  resetPasswordValidation,
} = require('../validations/AuthValidation');
const { validatePayload } = require('../validations');
const { authenticate, authorize } = require('../middlewares/AuthMiddleware');
const { authenticateRefresh } = require('../middlewares/RefreshAuthentication');
const dbTransaction = require('../middlewares/DBTransactionMiddleware');
const { upload } = require('../middlewares/UploadFileMiddleware');
const { authLimiter } = require('../middlewares/RateLimitMiddleware');

router.post('/login', authLimiter, loginValidation, validatePayload, AuthController.login);
router.post(
  '/refresh-token',
  authLimiter,
  authenticateRefresh,
  AuthController.refreshToken
);
router.get('/profile', authenticate, AuthController.getProfile);
router.post('/logout', authenticate, AuthController.logout);
router.put(
  '/update-user',
  authenticate,
  profileUpdateValidation,
  validatePayload,
  AuthController.updateProfile
);
router.post(
  '/register',
  authLimiter,
  dbTransaction,
  registerValidation,
  validatePayload,
  AuthController.register
);
router.post(
  '/upload-alumni',
  authenticate,
  authorize(['Admin', 'Hubin']),
  upload.single('file'),
  dbTransaction,
  uploadExcelValidation,
  validatePayload,
  AuthController.uploadAlumniSheet
);
router.post(
  '/create-alumni',
  authenticate,
  authorize(['Admin', 'Hubin']),
  dbTransaction,
  createAlumniValidation,
  validatePayload,
  AuthController.createAlumni
);
router.delete(
  '/alumni/:id',
  authenticate,
  authorize(['Admin', 'Hubin']),
  dbTransaction,
  deleteAlumniValidation,
  validatePayload,
  AuthController.deleteAlumni
);

router.post(
  '/forgot-password',
  authLimiter,
  forgotPasswordValidation,
  validatePayload,
  AuthController.forgotPassword
);

router.get(
  '/validate-token/:token',
  authLimiter,
  AuthController.validateToken
);

router.post(
  '/check-token-pin/:token',
  authLimiter,
  verifyOtpValidation,
  validatePayload,
  AuthController.checkTokenAndPin
);

router.post(
  '/reset-password/:token',
  authLimiter,
  resetPasswordValidation,
  validatePayload,
  AuthController.resetPassword
);

module.exports = router;
