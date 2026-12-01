const { validationResult } = require("express-validator");
const { hasValidSignature } = require("../utils/FileSignature");

let self = {};

self.validatePayload = (req, res, next) => {
  const result = validationResult(req);

  const systemErrors = result.array();
  const customErrors = req.excelErrors || [];

  if (systemErrors.length > 0 || customErrors.length > 0) {
    const error = new Error('Validation error');
    error.status = 422;
    error.errors = [...systemErrors, ...customErrors];
    return next(error);
  }

  next();
};

self.validatePhoto = (_, { req }) => {
  const file = req.file;
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxSize = 4 * 1024 * 1024;

  if (!file) throw new Error("File is required");

  if (!allowedTypes.includes(file.mimetype)) {
    throw new Error("File type must be jpeg, png, or webp");
  }

  if (file.size > maxSize) {
    throw new Error("File size must be less than 4MB");
  }

  if (!hasValidSignature(file)) {
    throw new Error("File content does not match its type");
  }

  return true;
};

self.validateExcel = (_, { req }) => {
  const file = req.file;
  const allowedTypes = ["application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"];
  const maxSize = 4 * 1024 * 1024;

  if (!file) throw new Error("File is required");

  if (!allowedTypes.includes(file.mimetype)) {
    throw new Error("File type must be excel");
  }

  if (file.size > maxSize) {
    throw new Error("File size must be less than 4MB");
  }

  if (!hasValidSignature(file)) {
    throw new Error("File content does not match its type");
  }

  return true;
};

module.exports = self;
