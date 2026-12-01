const express = require('express');
const router = express.Router();
const NotificationController = require('../controllers/NotificationController');
const {
  getNotificationsValidation,
  notificationIdValidation,
} = require('../validations/NotificationValidation');
const { validatePayload } = require('../validations');
const { authenticate } = require('../middlewares/AuthMiddleware');
const dbTransaction = require('../middlewares/DBTransactionMiddleware');

// Notifikasi bersifat personal: seluruh role hanya melihat notifikasi miliknya sendiri
router.get(
  '/',
  authenticate,
  getNotificationsValidation,
  validatePayload,
  NotificationController.getNotifications
);

router.get('/unread-count', authenticate, NotificationController.getUnreadCount);

router.put(
  '/read-all',
  authenticate,
  dbTransaction,
  NotificationController.markAllAsRead
);

router.put(
  '/:id/read',
  authenticate,
  dbTransaction,
  notificationIdValidation,
  validatePayload,
  NotificationController.markAsRead
);

router.delete(
  '/:id',
  authenticate,
  dbTransaction,
  notificationIdValidation,
  validatePayload,
  NotificationController.deleteNotification
);

module.exports = router;
