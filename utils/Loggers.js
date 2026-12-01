const winston = require('winston');
const path = require('path');

const isProduction = process.env.NODE_ENV === 'production';
const logDir = process.env.LOG_DIR || path.join(__dirname, '../logs');

const baseFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true })
);

const loggers = winston.createLogger({
  level: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),
  format: winston.format.combine(baseFormat, winston.format.json()),
  transports: [
    ...(!process.env.VERCEL ? [new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
    }),
    new winston.transports.File({ filename: path.join(logDir, 'combined.log') })] : []),
    // Console selalu aktif agar log terbaca lewat `docker logs`
    new winston.transports.Console({
      format: isProduction
        ? winston.format.json()
        : winston.format.combine(winston.format.colorize(), winston.format.simple()),
    }),
  ],
});

module.exports = loggers;
