const {
  getNotifications,
  countUnreadNotifications,
  findOwnNotification,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} = require('../services/NotificationService');
const { getPaginationMeta } = require('../utils/Pagination');

let self = {};

self.getNotifications = async (req, res, next) => {
  try {
    const { rows, count } = await getNotifications(req.user, req.query);
    res.sendSuccess(rows, 'Notifications fetched successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
};

self.getUnreadCount = async (req, res, next) => {
  try {
    const unread = await countUnreadNotifications(req.user);
    res.sendSuccess({ unread }, 'Unread notifications counted successfully');
  } catch (error) {
    next(error);
  }
};

self.markAsRead = async (req, res, next) => {
  try {
    const notification = await findOwnNotification(req.params.id, req.user, req.transaction);
    const result = await markAsRead(notification, req.transaction);
    res.sendSuccess(result, 'Notification marked as read');
  } catch (error) {
    next(error);
  }
};

self.markAllAsRead = async (req, res, next) => {
  try {
    const result = await markAllAsRead(req.user, req.transaction);
    res.sendSuccess(result, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
};

self.deleteNotification = async (req, res, next) => {
  try {
    const notification = await findOwnNotification(req.params.id, req.user, req.transaction);
    const result = await deleteNotification(notification, req.transaction);
    res.sendSuccess(result, 'Notification deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = self;
