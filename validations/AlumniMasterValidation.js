const { body, param, query } = require('express-validator');
const { Alumni } = require('../models');

const findAlumni = (id, req) =>
  Alumni.findOne({ where: { id, deletedAt: null }, transaction: req.transaction });

// Aturan field dipakai bersama oleh create (wajib) dan update (opsional)
const fullNameRule = (chain) =>
  chain
    .isString()
    .withMessage('full_name must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('full_name must be between 2 and 100 characters');

const nisnRule = (chain) =>
  chain
    .isNumeric()
    .withMessage('nisn must be numeric')
    .bail()
    .isLength({ min: 10, max: 10 })
    .withMessage('nisn must be 10 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const existing = await Alumni.findOne({
        where: { nisn: val },
        transaction: req.transaction,
      });
      if (existing && existing.id !== req.params.id) {
        throw new Error('NISN already exists');
      }
      return true;
    });

const majorRule = (chain) =>
  chain.isString().withMessage('major must be a string').bail().trim().notEmpty().withMessage('major cannot be empty');

const dateRule = (chain, label) => chain.isDate().withMessage(`${label} must be valid`);

const idParam = param('id')
  .notEmpty()
  .withMessage('id is required')
  .bail()
  .isUUID()
  .withMessage('id must be valid');

let self = {};

self.getAlumniListValidation = [
  query('is_registered')
    .optional()
    .isBoolean()
    .withMessage('is_registered must be a boolean'),
];

self.alumniIdValidation = [idParam];

self.createAlumniValidation = [
  fullNameRule(body('full_name').notEmpty().withMessage('full_name is required').bail()),
  nisnRule(body('nisn').notEmpty().withMessage('nisn is required').bail()),
  majorRule(body('major').notEmpty().withMessage('major is required').bail()),
  dateRule(body('start_date').notEmpty().withMessage('start_date is required').bail(), 'start_date'),
  dateRule(body('end_date').notEmpty().withMessage('end_date is required').bail(), 'end_date'),
];

self.updateAlumniValidation = [
  idParam.bail().custom(async (val, { req }) => {
    const alumni = await findAlumni(val, req);
    if (!alumni) throw new Error('Alumni not found');

    req.alumni = alumni;
    return true;
  }),
  fullNameRule(body('full_name').optional()),
  nisnRule(body('nisn').optional()),
  majorRule(body('major').optional()),
  dateRule(body('start_date').optional(), 'start_date'),
  dateRule(body('end_date').optional(), 'end_date'),
];

self.deleteAlumniValidation = [
  idParam.bail().custom(async (val, { req }) => {
    const alumni = await findAlumni(val, req);
    if (!alumni) throw new Error('Alumni not found');

    req.alumni = alumni;
    return true;
  }),
];

module.exports = self;
