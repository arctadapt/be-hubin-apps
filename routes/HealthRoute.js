const express = require('express');
const { sequelize } = require('../models');
const router = express.Router();

// Dipakai healthcheck Docker/load balancer; hanya mengembalikan status, tanpa detail internal
router.get('/', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.sendSuccess({ status: 'ok' }, 'Service is healthy');
  } catch {
    res.status(503).json({
      status: 503,
      message: 'Service unavailable',
      data: [],
      errors: [],
    });
  }
});

module.exports = router;
