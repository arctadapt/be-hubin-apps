const multer = require('multer');
const loggers = require('../utils/Loggers');
const HttpError = require('../utils/HttpError');
const { rollbackTransaction } = require('./DBTransactionMiddleware');

const MULTER_ERROR_MESSAGES = {
  LIMIT_FILE_SIZE: 'File size must be less than 5MB',
  LIMIT_UNEXPECTED_FILE: 'Unexpected file field',
};

const JWT_ERROR_NAMES = ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'];

const INTERNAL_ERROR_MESSAGE = 'Internal server error';

const validationError = (errors) => ({
  status: 422,
  message: 'Validation error',
  errors,
});

const toFieldErrors = (sequelizeErrors = [], suffix) =>
  sequelizeErrors.map((item) => ({
    msg: `${item.path} ${suffix}`,
    path: item.path,
    location: 'body',
  }));

// Menerjemahkan error apa pun menjadi { status, message, errors }.
// Pesan hanya diteruskan ke client untuk error 4xx; error 5xx selalu generik.
const normalizeError = (err) => {
  if (err instanceof multer.MulterError) {
    return validationError([
      {
        msg: MULTER_ERROR_MESSAGES[err.code] || err.message,
        path: err.field,
        location: 'body',
      },
    ]);
  }

  if (err.status === 422) return validationError(err.errors || []);

  if (JWT_ERROR_NAMES.includes(err.name)) {
    return { status: 401, message: 'Invalid or expired token', errors: [] };
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    return {
      status: 409,
      message: 'Data already exists',
      errors: toFieldErrors(err.errors, 'already exists'),
    };
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return {
      status: 409,
      message: 'Data is still referenced by or refers to other data',
      errors: [],
    };
  }

  if (err.name === 'SequelizeValidationError') {
    return validationError(toFieldErrors(err.errors, 'is invalid'));
  }

  // Dari body-parser
  if (err.type === 'entity.parse.failed') {
    return { status: 400, message: 'Malformed JSON body', errors: [] };
  }
  if (err.type === 'entity.too.large') {
    return { status: 413, message: 'Request body is too large', errors: [] };
  }

  const status = err.status || err.statusCode;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return { status, message: err.message, errors: err.errors || [] };
  }

  return { status: 500, message: INTERNAL_ERROR_MESSAGE, errors: [] };
};

const logError = (err, req, status) => {
  const context = {
    method: req.method,
    url: req.originalUrl,
    userId: req.user?.id,
    status,
  };

  if (status >= 500) {
    loggers.error(err.message, { ...context, stack: err.stack });
  } else {
    loggers.debug(err.message, context);
  }
};

const errorHandler = async (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const { status, message, errors } = normalizeError(err);
  logError(err, req, status);

  try {
    await rollbackTransaction(req);
  } catch (rollbackError) {
    loggers.error('Rollback error', { error: rollbackError.message });
  }

  res.status(status).json({ status, message, data: [], errors });
};

const notFoundHandler = (req, res, next) =>
  next(new HttpError(404, 'Route not found'));

module.exports = errorHandler;
module.exports.notFoundHandler = notFoundHandler;
