const express = require('express');
const router = express.Router();
const DashboardController = require('../controllers/DashboardController');
const { authenticate, authorize } = require('../middlewares/AuthMiddleware');

// Isi statistik menyesuaikan role pengguna yang sedang login
router.get(
  '/statistics',
  authenticate,
  authorize(['Admin', 'Hubin', 'Company', 'Alumni']),
  DashboardController.getStatistics
);

module.exports = router;
