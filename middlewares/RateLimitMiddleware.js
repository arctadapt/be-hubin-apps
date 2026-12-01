const { rateLimit } = require('express-rate-limit');
const HttpError = require('../utils/HttpError');

const toInt = (value, fallback) => Number.parseInt(value, 10) || fallback;

// Pembatasan dilewati di environment test agar pengujian tidak terkena 429.
const createLimiter = ({ windowMs, limit, message }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    // Diteruskan ke error handler agar format response 429 sama dengan error lainnya
    handler: (req, res, next) => next(new HttpError(429, message)),
  });

const WINDOW_MS = toInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000);

// Batas umum untuk seluruh endpoint API
const apiLimiter = createLimiter({
  windowMs: WINDOW_MS,
  limit: toInt(process.env.RATE_LIMIT_MAX, 300),
  message: 'Too many requests, please try again later',
});

// Lebih ketat untuk endpoint yang rawan brute force (login, OTP, reset password, register)
const authLimiter = createLimiter({
  windowMs: WINDOW_MS,
  limit: toInt(process.env.AUTH_RATE_LIMIT_MAX, 20),
  message: 'Too many authentication attempts, please try again later',
});

module.exports = { apiLimiter, authLimiter };
