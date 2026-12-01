const { body, param } = require("express-validator");
const { Expertise, Education, Certification, WorkExperience, OrganizationExperience, Document  } = require("../models");
const validateFile = require("./DocumentValidation");

let self = {};

self.createExpertiseValidation = [
  body('name')
    .notEmpty()
    .withMessage('name is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('name must be at least 2 characters long')
    .bail()
    .isLength({ max: 50 })
    .withMessage('name must be at most 50 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const existing = await Expertise.findOne({
        where: {
          name: val,
          user_id: req.user.id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });
      if (existing) throw new Error('Expertise with this name already exists');
      return true;
    }),
];

self.updateExpertiseValidation = [
  param("id")
    .notEmpty()
    .withMessage("id is required")
    .bail()
    .isUUID()
    .withMessage("id must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const expertise = await Expertise.findOne({
        where: { id: val, user_id: req.user.id, deletedAt: null },
        transaction: req.transaction,
      });
      if (!expertise) throw new Error("Expertise not found");

      req.expertise = expertise;
      return true;
    }),
  body("name")
    .optional()
    .notEmpty()
    .withMessage("name is required")
    .bail()
    .isLength({ min: 2 })
    .withMessage("name must be at least 2 characters long")
    .bail()
    .isLength({ max: 50 })
    .withMessage("name must be at most 50 characters long")
    .bail()
    .custom(async (val, { req }) => {
      const existing = await Expertise.findOne({
        where: {
          name: val,
          user_id: req.user.id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });

      if (existing) throw new Error("Expertise with this name already exists");
      return true;
    }),
];

self.deleteExpertiseValidation = [
  param("id")
    .notEmpty()
    .withMessage("id is required")
    .bail()
    .isUUID()
    .withMessage("id must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const expertise = await Expertise.findOne({
        where: {
          id: val,
          user_id: req.user.id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });

      if (!expertise) throw new Error("Expertise not found or already deleted");
      req.expertise = expertise;

      return true;
    }),
];

self.createEducationValidation = [
  body('level_education')
    .notEmpty()
    .withMessage('Level education is required')
    .bail()
    .isLength({ min: 2, max: 10})
    .withMessage("name must be between 2 and 10 characters long"),
  body("major")
    .notEmpty()
    .withMessage("Major is required")
    .bail()
    .isLength({ min: 2, max: 20})
    .withMessage("name must be between 2 and 20 characters long"),
  body("institution")
    .notEmpty()
    .withMessage("Institution is required")
    .bail()
    .isLength({ min: 2, max: 50})
    .withMessage("name must be between 2 and 50 characters long"),
  body("start_date")
    .notEmpty()
    .withMessage("Start date is required")
    .isDate()
    .withMessage("Start date must be a valid date"),
  body("end_date")
    .notEmpty()
    .withMessage("End date is required")
    .isDate()
    .withMessage("End date must be a valid date"),
];

self.updateEducationValidation = [
  param("id")
    .notEmpty()
    .withMessage("id is required")
    .bail()
    .isUUID()
    .withMessage("id must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const education = await Education.findOne({
        where: {
          id: val,
          user_id: req.user.id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });

      if (!education) throw new Error("Education not found or already deleted");
      req.education = education;

      return true;
    }),
  body('level_education')
    .optional()
    .notEmpty()
    .withMessage('Level education must not be empty')
    .bail()
    .isLength({ min: 2, max: 10})
    .withMessage("name must be between 2 and 10 characters long"),
  body("major")
    .optional()
    .notEmpty()
    .withMessage("Major is required")
    .bail()
    .isLength({ min: 2, max: 20})
    .withMessage("name must be between 2 and 20 characters long"),
  body("institution")
    .optional()
    .notEmpty()
    .withMessage("Institution is required")
    .bail()
    .isLength({ min: 2, max: 50})
    .withMessage("institution must be between 2 and 50 characters long"),
  body("start_date")
    .optional()
    .isDate()
    .withMessage("Start date must be a valid date"),
  body("end_date")
    .optional()
    .isDate()
    .withMessage("End date must be a valid date"),
];

self.deleteEducationValidation = [
  param("id")
    .notEmpty()
    .withMessage("id is required")
    .bail()
    .isUUID()
    .withMessage("id must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const education = await Education.findOne({
        where: {
          id: val,
          user_id: req.user.id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });

      if (!education) throw new Error("Education not found or already deleted");
      req.education = education;

      return true;
    }),
];

self.createCertificationValidation = [
  body('name')
    .notEmpty()
    .withMessage('Name is required')
    .bail()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters long'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must be under 500 characters'),
  body('institution')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Institution must be under 100 characters'),
  body('start_date')
    .notEmpty()
    .withMessage('Start date is required')
    .bail()
    .isDate()
    .withMessage('Start date must be a valid date'),
    body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be true or false')
    .bail()
    .custom((val, { req }) => {
      const end_date = req.body.end_date;

      if (end_date && val == true) {
          throw new Error('is_active must be empty if end_date is specified');
      }

      return true;
    }),
  body('end_date')
    .optional()
    .isDate()
    .withMessage("End date must be a valid date")
    .bail()
    .custom((val, { req }) => {
      const isActive = req.body.is_active;
      const start_date = req.body.start_date;
      
      if (val && isActive) {
          throw new Error('End date must be empty if certification is still active');
      }

      if (val <= start_date) {
          throw new Error('end_date must be higher than start_date');
      }
      

      return true;
    }),
];

self.updateCertificationValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const certification = await Certification.findOne({
        where: {
          id: val,
          user_id: req.user.id,
        },
        transaction: req.transaction,
      });

      if (!certification) throw new Error('Certification not found');
      req.certification = certification;

      return true;
    }),
  body('name')
    .optional()
    .notEmpty()
    .withMessage('Name must not be empty')
    .bail()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters long'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must be under 500 characters'),
  body('institution')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Organizer must be under 100 characters'),
  body('start_date')
    .optional()
    .isDate()
    .withMessage('Start date must be a valid date'),
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be true or false')
    .bail()
    .custom((val, { req }) => {
      const currentStatusCertification = req.certification?.is_active;
      const end_date = req.body.end_date;

      if (end_date && val == true || currentStatusCertification == true) {
          throw new Error('is_active must be empty if end_date is specified or already exist in older data');
      }

      return true;
    }),
  body('end_date')
    .optional()
    .isDate()
    .withMessage("End date must be a valid date")
    .bail()
    .custom((val, { req }) => {
      const currentEndDate = req.certification?.end_date;
      const isActive = req.body.is_active;
      const start_date = req.body.start_date;

      if (currentEndDate || val <= start_date) {
          throw new Error('end_date must be higher than start_date or already exist in older data');
      }
      
      if (currentEndDate || val && isActive) {
          throw new Error('End date must be empty if certification is still active or already exist in older data');
      }

      return true;
    }),
];

self.deleteCertificationValidation = [
  param("id")
    .notEmpty()
    .withMessage("id is required")
    .bail()
    .isUUID()
    .withMessage("id must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const certification = await Certification.findOne({
        where: {
          id: val,
          user_id: req.user.id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });

      if (!certification) throw new Error("Certification not found or already deleted");
      req.certification = certification;

      return true;
    }),
];

self.createWorkExperienceValidation = [
  body('position')
    .notEmpty().withMessage('Position is required')
    .isLength({ min: 2, max: 50 }).withMessage('Position must be between 2 and 50 characters'),
  
  body('company_name')
    .notEmpty().withMessage('Company name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Company name must be between 2 and 100 characters'),

  body('description')
    .optional()
    .isLength({ max: 500 }).withMessage('Description must be under 500 characters'),

  body('start_date')
    .notEmpty().withMessage('Start date is required')
    .isDate().withMessage('Start date must be a valid date'),

  body('end_date')
    .optional()
    .isDate().withMessage('End date must be a valid date')
    .bail()
    .custom((val, { req }) => {
      if (val && req.body.isContributing) {
        throw new Error('End date must be empty if work experience is still active');
      }

      if (val <= req.body.start_date) {
        throw new Error('End date must be after start date');
      }

      return true;
    }),

  body('isContributing')
    .optional()
    .isBoolean()
    .withMessage('isContributing must be true or false')
    .bail()
    .custom((val, { req }) => {
      if (req.body.end_date && val === true) {
        throw new Error('isContributing must be false if end_date is specified');
      }
      return true;
    }),
];

self.updateWorkExperienceValidation = [
  param('id')
    .notEmpty().withMessage('id is required')
    .isUUID().withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const workExperience = await WorkExperience.findOne({
        where: {
          id: val,
          user_id: req.user.id,
        },
        transaction: req.transaction,
      });

      if (!workExperience) throw new Error('Work experience not found');
      req.workExperience = workExperience;

      return true;
    }),
  body('position')
    .optional()
    .notEmpty()
    .withMessage('Position must not be empty')
    .isLength({ min: 2, max: 50 })
    .withMessage('Position must be between 2 and 50 characters'),
  body('company_name')
    .optional()
    .notEmpty()
    .withMessage('Company name must not be empty')
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must be under 500 characters'),
  body('start_date')
    .optional()
    .isDate()
    .withMessage('Start date must be a valid date'),
  body('end_date')
    .optional()
    .isDate().withMessage('End date must be a valid date')
    .bail()
    .custom((val, { req }) => {
      if (val && req.body.isContributing) {
        throw new Error('End date must be empty if work experience is still active');
      }

      if (val <= req.body.start_date) {
        throw new Error('End date must be after start date');
      }

      return true;
    }),
    body('isContributing')
    .optional()
    .isBoolean()
    .withMessage('isContributing must be true or false')
    .bail()
    .custom((val, { req }) => {
      if (req.body.end_date && val === true) {
        throw new Error('isContributing must be false if end_date is specified');
      }
      return true;
    }),
];

self.deleteWorkExperienceValidation = [
  param("id")
    .notEmpty()
    .withMessage("id is required")
    .bail()
    .isUUID()
    .withMessage("id must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const workExperience = await WorkExperience.findOne({
        where: {
          id: val,
          user_id: req.user.id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });

      if (!workExperience)
        throw new Error("Work experience not found or already deleted");

      req.workExperience = workExperience;

      return true;
    }),
];

self.createOrganizationExperienceValidation = [
  body('organization_name')
    .notEmpty()
    .withMessage('Organization name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Organization name must be between 2 and 100 characters'),
  body('position')
    .notEmpty()
    .withMessage('Position is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Position must be between 2 and 50 characters'),
  body('start_date')
    .notEmpty()
    .withMessage('Start date is required')
    .isDate()
    .withMessage('Start date must be a valid date'),
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be true or false')
    .bail()
    .custom((val, { req }) => {
      const currentIsActive = req.OrganizationExperience?.is_active;
      const end_date = req.body.end_date;

      if ((end_date && val === true) || currentIsActive === true) {
        throw new Error('is_active must be empty if end_date is specified or already exists in older data');
      }

      return true;
    }),
  body('end_date')
    .optional()
    .isDate()
    .withMessage('End date must be a valid date')
    .bail()
    .custom((val, { req }) => {
      const currentEndDate = req.OrganizationExperience?.end_date;
      const isActive = req.body.is_active;
      const start_date = req.body.start_date || req.OrganizationExperience?.start_date;

      if (val && val <= start_date) {
        throw new Error('End date must be after start date');
      }

      if ((currentEndDate || val) && isActive) {
        throw new Error('End date must be empty if organization is still active or already exists in older data');
      }

      return true;
    }),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must be under 500 characters'),
];

self.updateOrganizationExperienceValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const organizationExperience = await OrganizationExperience.findOne({
        where: {
          id: val,
          user_id: req.user.id,
        },
        transaction: req.transaction,
      });

      if (!organizationExperience) throw new Error('Organization experience not found');
      req.organization_experience = organizationExperience;

      return true;
    }),
  body('organization_name')
    .optional()
    .notEmpty()
    .withMessage('Organization name must not be empty')
    .bail()
    .isLength({ min: 2, max: 100 })
    .withMessage('Organization name must be between 2 and 100 characters'),
  body('position')
    .optional()
    .notEmpty()
    .withMessage('Position must not be empty')
    .bail()
    .isLength({ min: 2, max: 50 })
    .withMessage('Position must be between 2 and 50 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description must be under 500 characters'),
  body('start_date')
    .optional()
    .isDate()
    .withMessage('Start date must be a valid date'),
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be true or false')
    .bail()
    .custom((val, { req }) => {
      const currentIsActive = req.OrganizationExperience?.is_active;
      const end_date = req.body.end_date;

      if ((end_date && val === true) || currentIsActive === true) {
        throw new Error('is_active must be empty if end_date is specified or already exists in older data');
      }

      return true;
    }),
  body('end_date')
    .optional()
    .isDate()
    .withMessage('End date must be a valid date')
    .bail()
    .custom((val, { req }) => {
      const currentEndDate = req.OrganizationExperience?.end_date;
      const isActive = req.body.is_active;
      const start_date = req.body.start_date || req.OrganizationExperience?.start_date;

      if (val && val <= start_date) {
        throw new Error('End date must be after start date');
      }

      if ((currentEndDate || val) && isActive) {
        throw new Error('End date must be empty if organization is still active or already exists in older data');
      }

      return true;
    }),
];

self.deleteOrganizationExperienceValidation = [
  param("id")
    .notEmpty()
    .withMessage("id is required")
    .bail()
    .isUUID()
    .withMessage("id must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const organizationExperience = await OrganizationExperience.findOne({
        where: {
          id: val,
          user_id: req.user.id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });

      if (!organizationExperience) throw new Error("Certification not found or already deleted");
      req.organizationExperience = organizationExperience;

      return true;
    }),
];

self.createDocumentValidation = [
  body("type")
    .notEmpty()
    .withMessage("Document type is required")
    .bail()
    .isIn(["cv", "coverletter"])
    .withMessage("Document type must be either 'cv' or 'coverletter'"),
  body("file")
    .custom(async (val, { req }) => {
      validateFile(val, { req });
  
      const file = req.file;
      const userId = req.user?.id;
  
      const existing = await Document.findOne({
        where: {
          user_id: userId,
          file_name: file.originalname,
        },
      });
  
      if (existing) {
        throw new Error("File with the same name and size already exists");
      }
  
      return true;
    })  
];

self.updateDocumentValidation = [
  param("id")
    .notEmpty()
    .withMessage("Document ID is required")
    .bail()
    .isUUID()
    .withMessage("Document ID must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const doc = await Document.findOne({
        where: { id: val, user_id: req.user.id },
      });

      if (!doc) throw new Error("Document not found");

      req.document = doc;
      return true;
    }),
  body("type")
    .optional()
    .isIn(["cv", "coverletter"])
    .withMessage("Type must be 'cv' or 'coverletter'"),
  body("file")
    .optional()
    .custom((val, { req }) => {
      if (req.file) validateFile(val, { req });
      return true;
    }),
];

self.getDocumentFileValidation = [
  param("id")
    .notEmpty()
    .withMessage("Document ID is required")
    .bail()
    .isUUID()
    .withMessage("Document ID must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const doc = await Document.findOne({
        where: { id: val, deletedAt: null },
      });

      if (!doc) throw new Error("Document not found");

      req.document = doc;
      return true;
    }),
];

self.deleteDocumentValidation = [
  param("id")
    .notEmpty()
    .withMessage("Document ID is required")
    .bail()
    .isUUID()
    .withMessage("Document ID must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const doc = await Document.findOne({
        where: {
          id: val,
          user_id: req.user.id,
          deletedAt: null,
        },
      });

      if (!doc) throw new Error("Document not found");

      req.document = doc;
      return true;
    }),
];

module.exports = self;
