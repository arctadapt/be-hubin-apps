require('dotenv').config();

const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const ExtendResponse = require('./middlewares/ExtendResponseMiddleware');
const errorHandler = require('./middlewares/ErrorHandler');
const { apiLimiter } = require('./middlewares/RateLimitMiddleware');
const { servePublicFile } = require('./services/StorageService');
const router = require('./routes');
const healthRouter = require('./routes/HealthRoute');
const { mountApiDocs } = require('./docs');

const app = express();
if (process.env.VERCEL) require('./utils/Env').validateEnv();

const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim());

// Wajib diatur saat berjalan di belakang reverse proxy agar rate limit membaca IP client yang benar
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use(ExtendResponse);

app.use('/health', healthRouter);
mountApiDocs(app);
app.get('/uploads/:file', servePublicFile);
app.use('/v1', apiLimiter, router);

app.use(errorHandler.notFoundHandler);
app.use(errorHandler);

module.exports = app;
