const swaggerUi = require('swagger-ui-express');
const openApiSpec = require('./openapi');

// Dokumentasi aktif di non-production; di production aktifkan eksplisit dengan ENABLE_API_DOCS=true
const isDocsEnabled = () =>
  process.env.NODE_ENV !== 'production' || process.env.ENABLE_API_DOCS === 'true';

const mountApiDocs = (app) => {
  if (!isDocsEnabled()) return;

  app.get('/docs.json', (req, res) => res.json(openApiSpec));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { customSiteTitle: 'Hubin Apps API' }));
};

module.exports = { mountApiDocs };
