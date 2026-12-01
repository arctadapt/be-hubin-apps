const express = require("express");
const router = express.Router();
const AlumniController = require("../controllers/AlumniController");
const { validatePayload } = require("../validations");
const {
  createExpertiseValidation,
  updateExpertiseValidation,
  deleteExpertiseValidation,
  createEducationValidation,
  updateEducationValidation,
  deleteEducationValidation,
  createCertificationValidation,
  updateCertificationValidation,
  deleteCertificationValidation,
  createWorkExperienceValidation,
  updateWorkExperienceValidation,
  deleteWorkExperienceValidation,
  createOrganizationExperienceValidation,
  updateOrganizationExperienceValidation,
  deleteOrganizationExperienceValidation,
  createDocumentValidation,
  updateDocumentValidation,
  getDocumentFileValidation,
  deleteDocumentValidation
} = require("../validations/AlumniValidation");
const { authenticate, authorize } = require("../middlewares/AuthMiddleware");
const dbTransaction = require("../middlewares/DBTransactionMiddleware");
const { upload } = require("../middlewares/UploadFileMiddleware");

router.get(
  "/me",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  AlumniController.getProfile
)

router.post(
  "/expertise",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  createExpertiseValidation,
  validatePayload,
  AlumniController.createUserExpertise
);

router.put(
  "/expertise/:id",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  updateExpertiseValidation,
  validatePayload,
  AlumniController.updateUserExpertise
);

router.delete(
  "/expertise/:id",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  deleteExpertiseValidation,
  validatePayload,
  AlumniController.deleteUserExpertise
);

router.post(
  "/education",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  createEducationValidation,
  validatePayload,
  AlumniController.createUserEducation
);

router.put(
  '/education/:id',
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  updateEducationValidation,
  validatePayload,
  AlumniController.updateUserEducation
);

router.delete(
  '/education/:id',
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  deleteEducationValidation,
  validatePayload,
  AlumniController.deleteUserEducation
);

router.post(
  "/certification",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  createCertificationValidation,
  validatePayload,
  AlumniController.createUserCertification
);

router.put(
  '/certification/:id',
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  updateCertificationValidation,
  validatePayload,
  AlumniController.updateUserCertification
);

router.delete(
  '/certification/:id',
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  deleteCertificationValidation,
  validatePayload,
  AlumniController.deleteUserCertification
);

router.post(
  "/work-experience",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  createWorkExperienceValidation,
  validatePayload,
  AlumniController.createUserWorkExperience
);

router.put(
  '/work-experience/:id',
  authenticate,
  authorize(['Alumni']),
  dbTransaction,
  updateWorkExperienceValidation,
  validatePayload,
  AlumniController.updateUserWorkExperience
);

router.delete(
  '/work-experience/:id',
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  deleteWorkExperienceValidation,
  validatePayload,
  AlumniController.deleteUserWorkExperience
);

router.post(
  '/organization-experience',
  authenticate,
  authorize(['Alumni']),
  dbTransaction,
  createOrganizationExperienceValidation,
  validatePayload,
  AlumniController.createUserOrganizationExperience
);

router.put(
  '/organization-experience/:id',
  authenticate,
  authorize(['Alumni']),
  dbTransaction,
  updateOrganizationExperienceValidation,
  validatePayload,
  AlumniController.updateUserOrganizationExperience
);

router.delete(
  '/organization-experience/:id',
  authenticate,
  authorize(['Alumni']),
  dbTransaction,
  deleteOrganizationExperienceValidation,
  validatePayload,
  AlumniController.deleteUserOrganizationExperience
);

router.post(
  "/document",
  authenticate,
  authorize(["Alumni"]),
  upload.single("file"),
  dbTransaction,
  createDocumentValidation,
  validatePayload,
  AlumniController.createUserDocument
);

router.put(
  "/document/:id",
  authenticate,
  authorize(["Alumni"]),
  upload.single("file"),
  dbTransaction,
  updateDocumentValidation,
  validatePayload,
  AlumniController.updateUserDocument
);


router.get(
  "/document/:id/file",
  authenticate,
  authorize(["Admin", "Hubin", "Company", "Alumni"]),
  getDocumentFileValidation,
  validatePayload,
  AlumniController.getUserDocumentFile
);

router.delete(
  "/document/:id",
  authenticate,
  authorize(["Alumni"]),
  dbTransaction,
  deleteDocumentValidation,
  validatePayload,
  AlumniController.deleteUserDocument
);

module.exports = router;
