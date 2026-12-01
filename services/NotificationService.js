const { Op } = require('sequelize');
const { Notification } = require('../models');
const HttpError = require('../utils/HttpError');
const { getPagination } = require('../utils/Pagination');

const NOTIFICATION_TYPE = {
  APPLY_STATUS: 'apply_status',
};

let self = {};

self.NOTIFICATION_TYPE = NOTIFICATION_TYPE;

self.createNotification = async (payload, transaction) => {
  return await Notification.create(payload, { transaction });
};

self.getNotifications = async (user, query) => {
  const where = { user_id: user.id, deletedAt: null };

  if (query.is_read !== undefined) {
    where.readAt = query.is_read === 'true' ? { [Op.ne]: null } : null;
  }

  return await Notification.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    ...getPagination(query),
  });
};

self.countUnreadNotifications = async (user) => {
  return await Notification.count({
    where: { user_id: user.id, deletedAt: null, readAt: null },
  });
};

// Notifikasi hanya bisa diakses pemiliknya
self.findOwnNotification = async (id, user, transaction) => {
  const notification = await Notification.findOne({
    where: { id, user_id: user.id, deletedAt: null },
    transaction,
  });
  if (!notification) throw HttpError.notFound('Notification not found');

  return notification;
};

self.markAsRead = async (notification, transaction) => {
  if (!notification.readAt) {
    await notification.update({ readAt: new Date() }, { transaction });
  }

  return notification;
};

self.markAllAsRead = async (user, transaction) => {
  const [updated] = await Notification.update(
    { readAt: new Date() },
    {
      where: { user_id: user.id, deletedAt: null, readAt: null },
      transaction,
    }
  );

  return { updated };
};

self.deleteNotification = async (notification, transaction) => {
  await notification.update({ deletedAt: new Date() }, { transaction });

  return notification;
};

module.exports = self;
