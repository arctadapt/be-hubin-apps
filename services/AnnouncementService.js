const { Announcement } = require('../models');
const { createUserActivity } = require('./UserActivityService');
const { getPagination, searchCondition } = require('../utils/Pagination');

let self = {};
self.createAnnouncement = async (user, payload, transaction) => {
  try {
    const announcement = await Announcement.create({
      ...payload,
      user_id: user.id,
    }, { transaction });

    const activityPayload = {
      user_id: user.id,
      activity_name: `Created a new announcement "${announcement.title}"`,
    };

    await createUserActivity(activityPayload, transaction);

    return announcement;
  } catch (error) {
    throw error;
  }
}

self.getAnnouncements = async (query, transaction) => {
  try {
    return await Announcement.findAndCountAll({
      where: {
        deletedAt: null,
        ...searchCondition(query.search, ['title']),
      },
      order: [['createdAt', 'DESC']],
      ...getPagination(query),
      transaction,
    });
  } catch (error) {
    throw error;
  }
}

self.getAnnouncementById = async (id, transaction) => {
  try {
    return await Announcement.findOne({
      where: {
        id,
        deletedAt: null,
      },
      transaction,
    });
  } catch (error) {
    throw error;
  }
};

self.updateAnnouncement = async (announcement, payload, transaction) => {
  try {
    const updatedAnnouncement = await announcement.update(payload, { transaction });
    const activityPayload = {
      user_id: announcement.user_id,
      activity_name: `Updated announcement "${updatedAnnouncement.title}"`,
    };
    await createUserActivity(activityPayload, transaction);
    return updatedAnnouncement;
  } catch (error) {
    throw error;
  }
}

self.deleteAnnouncement = async (announcement, transaction) => {
  try {
    announcement.deletedAt = new Date();
    await announcement.save({ transaction });
    const activityPayload = {
      user_id: announcement.user_id,
      activity_name: `Deleted announcement "${announcement.title}"`,
    };
    await createUserActivity(activityPayload, transaction);
    return announcement;
  } catch (error) {
    throw error;
  }
}

module.exports = self;