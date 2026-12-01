const { Op } = require('sequelize');
const { Alumni, User } = require('../models');
const { createUserActivity } = require('./UserActivityService');
const { getPagination, searchCondition } = require('../utils/Pagination');
const HttpError = require('../utils/HttpError');

const ALUMNI_UPDATABLE_FIELDS = ['full_name', 'nisn', 'major', 'start_date', 'end_date'];

// Filter hanya dipakai jika dikirim oleh client
const getAlumniFilter = (query) => {
  const filter = {};

  if (query.major) filter.major = query.major;
  if (query.is_registered !== undefined) {
    filter.user_id = query.is_registered === 'true' ? { [Op.ne]: null } : null;
  }

  return filter;
};

let self = {};

self.getAlumniList = async (query) => {
  return await Alumni.findAndCountAll({
    where: {
      deletedAt: null,
      ...getAlumniFilter(query),
      ...searchCondition(query.search, ['full_name', 'nisn', 'major']),
    },
    order: [['createdAt', 'DESC']],
    ...getPagination(query),
  });
};

self.getAlumniById = async (id) => {
  const alumni = await Alumni.findOne({
    where: { id, deletedAt: null },
    include: [{ association: 'user', attributes: ['id', 'username', 'email', 'phone'], required: false }],
  });
  if (!alumni) throw HttpError.notFound('Alumni not found');

  return alumni;
};

self.createAlumni = async (user, payload, transaction) => {
  const newAlumni = await Alumni.create(payload, { transaction });

  await createUserActivity(
    {
      user_id: user?.id,
      activity_name: `${user?.username} created alumni at ${new Date()}`,
    },
    transaction
  );

  return newAlumni;
};

self.updateAlumni = async (user, alumni, payload, transaction) => {
  await alumni.update(payload, { fields: ALUMNI_UPDATABLE_FIELDS, transaction });

  await createUserActivity(
    {
      user_id: user.id,
      activity_name: `${user.username} updated alumni at ${new Date()}`,
    },
    transaction
  );

  return alumni;
};

// Data alumni yang masih terhubung ke akun aktif tidak boleh dihapus agar profil akun tidak rusak
self.deleteAlumni = async (user, alumni, transaction) => {
  if (alumni.user_id) {
    const activeAccount = await User.findOne({
      where: { id: alumni.user_id, deletedAt: null },
      attributes: ['id'],
      transaction,
    });
    if (activeAccount) {
      throw HttpError.conflict('Alumni is linked to an active user account');
    }
  }

  await alumni.destroy({ transaction });

  await createUserActivity(
    {
      user_id: user?.id,
      activity_name: `${user?.username} deleted alumni at ${new Date()}`,
    },
    transaction
  );

  return alumni;
};

module.exports = self;
