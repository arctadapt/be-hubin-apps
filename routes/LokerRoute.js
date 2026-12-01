const express = require('express');
const router = express.Router();
const LokerController = require('../controllers/LokerController');
const { authenticate, authorize } = require('../middlewares/AuthMiddleware');
const dbTransaction = require("../middlewares/DBTransactionMiddleware");
const { validatePayload } = require("../validations");
const { 
  createCategoryValidation, 
  updateCategoryValidation, 
  deleteCategoryValidation, 
  createJobValidation, 
  createJobQuestionValidation, 
  updateJobValidation, 
  updateJobQuestionValidation,
  deleteJobValidation,
  deleteJobQuestionValidation, 
  createApplyValidation,
  getApplyByJobValidation,
  getApplyByJobUserValidation,
  updateApplyStatusValidation,
  deleteUserAnswerValidation,
  deleteApplyDocumentValidation,
  deleteApplyValidation,
  toggleJobWishlistValidation,
  getJobsValidation
} = require('../validations/LokerValidation');

router.get(
  "/category",
  authenticate,
  authorize(["Admin", "Company", "Alumni"]),
  LokerController.getAllCategories
)

router.get(
  "/category/:id",
  authenticate,
  authorize(["Admin", "Company", "Alumni"]),
  LokerController.getCategoryById
)

router.post(
  "/category",
  authenticate,
  authorize(["Admin"]),
  dbTransaction,
  createCategoryValidation,
  validatePayload,
  LokerController.storeCategory
);

router.put(
  "/category/:id",
  authenticate,
  authorize(["Admin"]),
  dbTransaction,
  updateCategoryValidation,
  validatePayload,
  LokerController.updateCategory
)

router.delete(
  "/category/:id",
  authenticate,
  authorize(["Admin"]),
  dbTransaction,
  deleteCategoryValidation,
  validatePayload,
  LokerController.deleteCategory
);

router.get(
  "/job",
  authenticate,
  authorize(["Admin", "Company", "Alumni"]),
  dbTransaction,
  getJobsValidation,
  validatePayload,
  LokerController.getAllJobs
)

router.get(
  "/job/:id",
  authenticate,
  authorize(["Admin", "Company", "Alumni"]),
  dbTransaction,
  LokerController.getJobsById
)

router.post(
  "/job",
  authenticate,
  authorize(["Company"]),
  dbTransaction,
  createJobValidation,
  validatePayload,
  LokerController.storeJob
)

router.post(
  "/job/:jobId/question",
  authenticate,
  authorize(["Company"]),
  dbTransaction,
  createJobQuestionValidation,
  validatePayload,
  LokerController.storeJobQuestion
)

router.put(
  "/job/:id",
  authenticate,
  authorize(["Company"]),
  dbTransaction,
  updateJobValidation,
  validatePayload,
  LokerController.updateJob
)

router.put(
  "/job/:jobId/question/:id",
  authenticate,
  authorize(["Company"]),
  dbTransaction,
  updateJobQuestionValidation,
  validatePayload,
  LokerController.updateJobQuestions
)

router.delete(
  "/job/:id",
  authenticate,
  authorize(["Company"]),
  dbTransaction,
  deleteJobValidation,
  validatePayload,
  LokerController.deleteJob
)

router.delete(
  "/job/:jobId/question/:id",
  authenticate,
  authorize(["Company"]),
  dbTransaction,
  deleteJobQuestionValidation,
  validatePayload,
  LokerController.deleteJobQuestion
)

router.post(
  "/apply",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  createApplyValidation,
  validatePayload,
  LokerController.createApply
)

router.get(
  "/apply",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  LokerController.getApplyByUserId
)

router.get(
  "/apply/job/:id",
  authenticate,
  authorize(["Company"]),
  dbTransaction,
  getApplyByJobValidation,
  validatePayload,
  LokerController.getApplyByJobId
)

router.get(
  "/apply/:jobId/:userId",
  authenticate,
  authorize(["Company"]),
  dbTransaction,
  getApplyByJobUserValidation,
  validatePayload,
  LokerController.getApplyByJobIdAndUserId
)

router.put(
  "/apply/:id/status",
  authenticate,
  authorize(["Company"]),
  dbTransaction,
  updateApplyStatusValidation,
  validatePayload,
  LokerController.updateApplyStatus
)

router.delete(
  "/apply/answer/:applyId/:questionId",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  deleteUserAnswerValidation,
  validatePayload,
  LokerController.deleteUserAnswer
)

router.delete(
  '/apply/document/:applyId/:documentId',
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  deleteApplyDocumentValidation,
  validatePayload,
  LokerController.deleteApplyDocument
)

router.delete(
  "/apply/:id",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  deleteApplyValidation,
  validatePayload,
  LokerController.deleteApply
)

router.post(
  "/wishlist",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  toggleJobWishlistValidation,
  validatePayload,
  LokerController.toggleJobWishlist
)

router.get(
  "/wishlist",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  LokerController.getWishlist
)

module.exports = router;
