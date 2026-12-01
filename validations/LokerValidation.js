const { body, param, query } = require('express-validator');
const moment = require('moment');
const { APPLY_STATUS, canTransitionApplyStatus } = require('../utils/ApplyStatus');
const { Category, Job, JobQuestion, Company, Document, Apply, User } = require('../models');

// Company hanya boleh mengelola lowongannya sendiri
const findOwnJob = (id, req) =>
  Job.findOne({
    where: { id, deletedAt: null },
    include: [
      { association: 'company', where: { user_id: req.user.id }, attributes: [] },
    ],
    transaction: req.transaction,
  });


// end_date tanpa jam (00:00) dianggap berlaku sampai akhir hari tersebut
const getApplyDeadline = (endDate) => {
  const deadline = moment(endDate);
  return deadline.isSame(deadline.clone().startOf('day'))
    ? deadline.endOf('day')
    : deadline;
};

// Alumni hanya boleh mengelola lamarannya sendiri
const findOwnApply = (id, req) =>
  Apply.findOne({
    where: { id, user_id: req.user.id, deletedAt: null },
    transaction: req.transaction,
  });

let self = {};

self.getJobsValidation = [
  query('category_id')
    .optional()
    .isUUID()
    .withMessage('category_id must be valid UUID'),
  query('company_id')
    .optional()
    .isUUID()
    .withMessage('company_id must be valid UUID'),
  query('placement')
    .optional()
    .isIn(['on_site', 'remote'])
    .withMessage("placement must be either 'on_site' or 'remote'"),
  query('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be a boolean'),
];

self.createCategoryValidation = [
  body("category_name")
    .notEmpty()
    .withMessage("Category name is required")
    .isString()
    .custom(async (val, { req }) => {
      const existingCategory = await Category.findOne({
        where: { category_name: val },
        transaction: req.transaction,
      });
      if (existingCategory) {
        throw new Error("Category name already exists");
      }
      return true;
    }),
];

self.updateCategoryValidation = [
  param("id")
    .notEmpty()
    .withMessage("Category ID is required")
    .isUUID()
    .custom(async (val, { req }) => {
      const findCategory = await Category.findByPk(val, {
        transaction: req.transaction,
      });
      if (!findCategory) throw new Error("Category not found");
      req.category = findCategory;
      return true;
    }),
  body("category_name")
    .optional()
    .isString()
    .withMessage("Category name must be a string")
    .isLength({ min: 2, max: 50 })
    .withMessage("Category name must be between 2 and 50 characters")
    .custom(async (val, { req }) => {
      const existingCategory = await Category.findOne({
        where: { category_name: val },
        transaction: req.transaction,
      });
      if (existingCategory) {
        throw new Error("Category name already exists");
      }
    }),
];

self.deleteCategoryValidation = [
  param("id")
    .notEmpty()
    .withMessage("ID is required")
    .isUUID()
    .custom(async (val, { req }) => {
      const findCategory = await Category.findByPk(val, {
        where: { deletedAt: null },
        transaction: req.transaction,
      });
      if (!findCategory) throw new Error("Category not found");
      req.category = findCategory;
      return true;
    }),
];

self.createJobValidation = [
  body("category_id")
    .notEmpty()
    .withMessage("Category ID is required")
    .isUUID()
    .custom(async (val, { req }) => {
      const category = await Category.findByPk(val, {
        transaction: req.transaction,
      });
      if (!category) throw new Error("Category not found");
      req.category = category;
      return true;
    }),
  body("title")
    .notEmpty()
    .withMessage("Job title is required")
    .isString()
    .isLength({ min: 2, max: 100 })
    .withMessage("Job title must be between 2 and 100 characters"),
  body("description")
    .notEmpty()
    .withMessage("Job description is required")
    .isString()
    .isLength({ min: 10, max: 500 }),
  body("position")
    .notEmpty()
    .withMessage("Position is required")
    .bail()
    .isString()
    .isLength({ min: 2, max: 100 })
    .withMessage("Position must be between 2 and 100 characters"),
  body("placement")
    .notEmpty()
    .withMessage("Placement is required")
    .isIn(["on_site", "remote"])
    .withMessage("Placement must be either 'on_site' or 'remote'"),
  body("salary")
    .notEmpty()
    .withMessage("Salary is required")
    .isInt({ min: 0 })
    .withMessage("Salary must be a positive integer"),
  body("requirement")
    .notEmpty()
    .withMessage("Requirement is required")
    .isString()
    .isLength({ min: 10, max: 500 }),
  body("start_date")
    .notEmpty()
    .withMessage("Start date is required")
    .isISO8601()
    .withMessage("Start date must be a valid date"),
  body("end_date")
    .notEmpty()
    .withMessage("End date is required")
    .isISO8601()
    .withMessage("End date must be a valid date")
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.start_date)) {
        throw new Error("End date must be after start date");
      }
      return true;
    }),
];

self.createJobQuestionValidation = [
  param("jobId")
    .notEmpty()
    .withMessage("Job ID is required")
    .isUUID()
    .custom(async (val, { req }) => {
      const job = await findOwnJob(val, req);
      if (!job) throw new Error("Job not found");
      req.job = job;
      return true;
    }),
  body("questions")
    .isArray()
    .withMessage("Questions must be an array")
    .custom((val) => {
      if (val.length === 0) throw new Error("At least one question is required");
      return true;
    }),
  body("questions.*.title")
    .notEmpty()
    .withMessage("Question title is required")
    .isString()
    .withMessage("Question title must be a string")
    .isLength({ min: 5, max: 255 })
    .withMessage("Question title must be between 5 and 255 characters"),
]

self.updateJobValidation = [
  param("id")
    .notEmpty()
    .withMessage("Job ID is required")
    .isUUID()
    .custom(async (val, { req }) => {
      const findJob = await findOwnJob(val, req);
      if (!findJob) throw new Error("Job not found");
      req.job = findJob;
      return true;
    }),
  body("category_id")
    .optional()
    .isUUID()
    .custom(async (val, { req }) => {
      const category = await Category.findByPk(val, {
        transaction: req.transaction,
      });
      if (!category) throw new Error("Category not found");
      req.category = category;
      return true;
    }),
  body("title")
    .optional()
    .isString()
    .isLength({ min: 2, max: 100 })
    .withMessage("Job title must be between 2 and 100 characters"),
  body("position")
    .optional()
    .isString()
    .isLength({ min: 2, max: 100 })
    .withMessage("Position must be between 2 and 100 characters"),
  body("description")
    .optional()
    .isString()
    .isLength({ min: 10, max: 500 })
    .withMessage("Job description must be between 10 and 500 characters"),
  body("requirement")
    .optional()
    .isString()
    .isLength({ min: 10, max: 500 })
    .withMessage("Requirement must be between 10 and 500 characters"),
  body("placement")
    .optional()
    .isIn(["on_site", "remote"])
    .withMessage("Placement must be either 'on_site' or 'remote'"),
  body("salary")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Salary must be a positive integer"),
  body("start_date")
    .optional()
    .isISO8601()
    .withMessage("Start date must be a valid date"),
  body("end_date")
    .optional()
    .isISO8601()
    .withMessage("End date must be a valid date")
    .custom((value, { req }) => {
      const startDate = req.body.start_date ?? req.job?.start_date;
      if (new Date(value) <= new Date(startDate)) {
        throw new Error("End date must be after start date");
      }
      return true;
    }),
  body("isActive")
    .optional()
    .isBoolean()
    .withMessage("isActive must be a boolean"),
];

self.updateJobQuestionValidation = [
  param("jobId")
    .notEmpty()
    .isUUID()
    .withMessage("Job ID is required")
    .custom(async (val, { req }) => {
      const job = await findOwnJob(val, req);
      if (!job) throw new Error("Job not found");
      req.job = job;
      return true;
    }),
  param("id")
    .notEmpty()
    .isUUID()
    .withMessage("Question ID is required")
    .custom(async (val, { req }) => {
      const question = await JobQuestion.findByPk(val);
      if (!question) throw new Error("Job question not found");
      if (question.job_id !== req.params.jobId) {
        throw new Error("This question does not belong to the specified job");
      }
      req.jobQuestion = question;
      return true;
    }),
  body("title")
    .notEmpty()
    .withMessage("Title is required")
    .isString()
    .withMessage("Title must be a string")
    .isLength({ min: 5, max: 255 })
    .withMessage("Title must be 5 to 255 characters"),
];

self.deleteJobValidation = [
  param("id")
    .notEmpty()
    .isUUID()
    .withMessage("Job ID is required")
    .custom(async (val, { req }) => {
      const job = await findOwnJob(val, req);
      if (!job) throw new Error("Job not found");
      req.job = job;
      return true;
    }),
]

self.deleteJobQuestionValidation = [
  param("jobId")
    .notEmpty()
    .isUUID()
    .withMessage("Job ID is required")
    .custom(async (val, { req }) => {
      const job = await findOwnJob(val, req);
      if (!job) throw new Error("Job not found");
      req.job = job;
      return true;
    }),
  param("id")
    .notEmpty()
    .isUUID()
    .withMessage("Question ID is required")
    .custom(async (val, { req }) => {
      const question = await JobQuestion.findOne({
        where: {
          id: val,
          job_id: req.params.jobId,
          deletedAt: null,
        },
        transaction: req.transaction,
      });
      if (!question) throw new Error("Job question not found");
      req.jobQuestion = question;
      return true;
    }),
];

self.createApplyValidation = [
  body('job_id')
    .notEmpty()
    .isUUID()
    .withMessage('Job ID is Required')
    .custom(async (val, { req }) => {
      const isApplied = await Apply.findOne({
        where: {
          job_id: val,
          user_id: req.user.id,
          deletedAt: null
        },
        transaction: req.transaction,
      })
      if (isApplied) throw new Error('You have already applied for this job');

      const findJob = await Job.findOne({
        where: {
          id: val,
          deletedAt: null,
        },
        transaction: req.transaction,
      });
      if (!findJob) throw new Error('Job not found');
      if (!findJob.isActive) throw new Error('Job is no longer active');

      const now = moment();
      if (now.isBefore(moment(findJob.start_date)))
        throw new Error('Job application has not opened yet');
      if (now.isAfter(getApplyDeadline(findJob.end_date)))
        throw new Error('Job application has been closed');

      req.job = findJob;
      return true;
    }),
  body('user_answers')
    .optional()
    .isArray()
    .withMessage('User Answers must be an array'),
  body('user_answers.*.job_question_id')
    .notEmpty()
    .withMessage('Job Question ID is required')
    .bail()
    .isUUID()
    .withMessage('Job Question ID must be valid UUID')
    .bail()
    .custom(async (val, { req }) => {
      if (!req.body.job_id) return true;

      const question = await JobQuestion.findOne({
        where: {
          id: val,
          job_id: req.body.job_id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });
      if (!question) throw new Error('Job question not found');
      return true;
    }),
  body('user_answers.*.answer')
    .notEmpty()
    .withMessage('Answer is required')
    .bail()
    .isString()
    .withMessage('Answer must be a string')
    .bail()
    .isLength({ max: 255 })
    .withMessage('Answer must be less then 255 characters'),
  body('documents')
    .notEmpty()
    .withMessage('Documents are required')
    .bail()
    .isArray()
    .withMessage('Documents must be an array')
    .bail()
    .custom((val) => {
      if (!val.length) {
        throw new Error('Documents must contain at least one item');
      }
      return true;
    }),
  body('documents.*.document_id')
    .notEmpty()
    .withMessage('Document ID is required')
    .bail()
    .isUUID()
    .withMessage('Document ID must be valid UUID')
    .bail()
    .custom(async (val, { req }) => {
      const findDoc = await Document.findOne({
        where: {
          id: val,
          user_id: req.user.id,
          deletedAt: null,
        },
        transaction: req.transaction,
      });
      if (!findDoc) throw new Error('Document not found');

       if (!req._docTypes) {
         req._docTypes = [];
       }

       if (req._docTypes.includes(findDoc.type)) {
         throw new Error(
           `Duplicate document type not allowed: ${findDoc.type}`
         );
       }

       req._docTypes.push(findDoc.type);
       return true;
    }),
];

self.getApplyByJobValidation = [
  param("id")
    .notEmpty()
    .withMessage("Job ID is required")
    .bail()
    .isUUID()
    .withMessage("Job ID must be valid UUID")
    .bail()
    .custom(async (val, { req }) => {
      const job = await findOwnJob(val, req);
      if (!job) throw new Error("Job not found");
      req.job = job;
      return true;
    }),
];

self.getApplyByJobUserValidation = [
  param("jobId")
    .notEmpty()
    .withMessage("Job ID is required")
    .bail()
    .isUUID()
    .withMessage("Job ID must be valid UUID")
    .bail()
    .custom(async (val, { req }) => {
      const job = await findOwnJob(val, req);
      if (!job) throw new Error("Job not found");
      req.jobData = job;
      return true;
    }),
  param("userId")
    .notEmpty()
    .withMessage("User ID is required")
    .bail()
    .isUUID()
    .withMessage("User ID must be valid UUID")
    .bail()
    .custom(async (val, { req }) => {
      const user = await User.findOne({
        where: { id: val, deletedAt: null },
        attributes: ['id'],
        transaction: req.transaction,
      });
      if (!user) throw new Error("User not found");

      if (!req.jobData) return true;

      const apply = await Apply.findOne({
        where: { job_id: req.jobData.id, user_id: val, deletedAt: null },
        attributes: ['id'],
        transaction: req.transaction,
      });
      if (!apply) throw new Error("Apply not found");
      req.userData = user;
      return true;
    }),
];

self.updateApplyStatusValidation = [
  param("id")
    .notEmpty()
    .withMessage("Apply ID is required")
    .bail()
    .isUUID()
    .withMessage("Apply ID must be valid UUID")
    .bail()
    .custom(async (val, { req }) => {
      const apply = await Apply.findOne({
        where: { id: val, deletedAt: null },
        include: [
          {
            association: 'job',
            required: true,
            attributes: ['id'],
            include: [
              {
                association: 'company',
                where: { user_id: req.user.id },
                attributes: [],
              },
            ],
          },
        ],
        transaction: req.transaction,
      });
      if (!apply) throw new Error("Apply not found");
      req.apply = apply;
      return true;
    }),
  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .bail()
    .isIn([APPLY_STATUS.REVIEWED, APPLY_STATUS.APPROVED, APPLY_STATUS.REJECTED])
    .withMessage("Status must be 'reviewed', 'approved', or 'rejected'")
    .bail()
    .custom((val, { req }) => {
      if (!req.apply) return true;

      // Pengecekan awal untuk pesan validasi; pengecekan final (dengan row lock) ada di service
      if (!canTransitionApplyStatus(req.apply.status, val)) {
        throw new Error(
          `Cannot change apply status from '${req.apply.status}' to '${val}'`
        );
      }
      return true;
    }),
];

self.deleteUserAnswerValidation = [
  param("applyId")
    .notEmpty()
    .withMessage("Apply ID is required")
    .bail()
    .isUUID()
    .withMessage("Apply ID must be valid UUID")
    .bail()
    .custom(async (val, { req }) => {
      const apply = await findOwnApply(val, req);
      if (!apply) throw new Error("Apply not found");
      req.apply = apply;
      return true;
    }),
  param("questionId")
    .notEmpty()
    .withMessage("Question ID is required")
    .bail()
    .isUUID()
    .withMessage("Question ID must be valid UUID")
    .bail()
    .custom(async (val, { req }) => {
      if (!req.apply) return true;

      const question = await JobQuestion.findOne({
        where: { id: val, job_id: req.apply.job_id, deletedAt: null },
        transaction: req.transaction,
      });
      if (!question) throw new Error("Question not found");
      req.question = question;
      return true;
    }),
]

self.deleteApplyDocumentValidation = [
  param("applyId")
    .notEmpty()
    .withMessage("Apply ID is required")
    .bail()
    .isUUID()
    .withMessage("Apply ID must be valid UUID")
    .bail()
    .custom(async (val, { req }) => {
      const apply = await findOwnApply(val, req);
      if (!apply) throw new Error("Apply not found");
      req.apply = apply;
      return true;
    }),
  param("documentId")
    .notEmpty()
    .withMessage("Document ID is required")
    .bail()
    .isUUID()
    .withMessage("Document ID must be valid UUID")
    .bail()
    .custom(async (val, { req }) => {
      const document = await Document.findOne({
        where: { id: val, user_id: req.user.id, deletedAt: null },
        transaction: req.transaction,
      });
      if (!document) throw new Error("Document not found");
      req.document = document;
      return true;
    }),
]

self.deleteApplyValidation = [
  param("id")
    .notEmpty()
    .withMessage("Apply ID is required")
    .bail()
    .isUUID()
    .withMessage("Apply ID must be valid UUID")
    .bail()
    .custom(async (val, { req }) => {
      const apply = await findOwnApply(val, req);
      if (!apply) throw new Error("Apply not found");
      req.apply = apply;
      return true;
    }),
]

self.toggleJobWishlistValidation = [
  body('job_id')
    .notEmpty()
    .withMessage('Job ID is required')
    .bail()
    .isUUID()
    .withMessage('Job ID must be valid UUID')
    .bail()
    .custom(async (val, { req }) => {
      const job = await Job.findOne({
        where: { id: val, deletedAt: null },
        transaction: req.transaction,
      });
      if (!job) throw new Error('Job not found');
      req.job = job;
      return true;
    }),
]

module.exports = self;