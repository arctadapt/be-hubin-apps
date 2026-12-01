const { Role, User, UserRole, Company, UserActivity } = require('../models');
const bcryptjs = require('bcryptjs');
const { Op } = require('sequelize');
const { createUserActivity } = require('./UserActivityService');
const { getPagination, searchCondition } = require('../utils/Pagination');

// Admin dapat melihat akun aktif (default), akun terhapus, atau keduanya
const getUserStatusCondition = (status = 'active') => {
  if (status === 'deleted') return { deletedAt: { [Op.ne]: null } };
  if (status === 'all') return {};

  return { deletedAt: null };
};

let self = {};

self.createHubin = async (user, payload, transaction) => {
  try {
    const hubinRole = await Role.findOne({
      where: { role_name: 'Hubin' },
      transaction,
    });
    if (!hubinRole) {
      throw new Error('Hubin role not found');
    }

    const hashedPassword = await bcryptjs.hash(payload.password, 10);

    const hubin = await User.create(
      {
        ...payload,
        password: hashedPassword,
      },
      { transaction }
    );

    await UserRole.create(
      {
        user_id: hubin.id,
        role_id: hubinRole.id,
      },
      { transaction }
    );

    await hubin.reload({
      include: [
        {
          association: 'roles',
          through: { attributes: [] },
        },
      ],
      transaction,
    });

    await createUserActivity(
      {
        user_id: user.id,
        activity_name: `${user.username} created a hubin at ${new Date()}`,
      },
      transaction
    );

    return hubin;
  } catch (error) {
    throw error;
  }
};

self.insertUserCompany = async (user, payload, transaction) => {
  try {
    const {
      username,
      first_name,
      last_name,
      phone,
      email,
      password,
      company_name,
      company_logo,
      description,
      location,
    } = payload;

    const companyRole = await Role.findOne({
      where: {
        role_name: 'Company',
      },
      transaction,
    });

    const hashedPassword = await bcryptjs.hash(password, 10);

    const userPayload = {
      username,
      first_name,
      last_name,
      phone,
      email,
      password: hashedPassword,
    };

    const newUser = await User.create(userPayload, { transaction });

    await UserRole.create(
      {
        user_id: newUser.id,
        role_id: companyRole.id,
      },
      { transaction }
    );

    const companyPayload = {
      user_id: newUser.id,
      company_name,
      company_logo,
      description,
      location,
    };

    await Company.create(companyPayload, { transaction });

    await newUser.reload({
      include: [
        {
          association: 'roles',
          through: { attributes: [] },
        },
        {
          association: 'company',
        },
      ],
      transaction,
    });

    await createUserActivity(
      {
        user_id: user.id,
        activity_name: `${user.username} created a user company at ${new Date()}`,
      },
      transaction
    );

    return newUser;
  } catch (error) {
    throw error;
  }
};

self.updateCompany = async (oldCompanyData, payload, transaction) => {
  try {
    await oldCompanyData.update(payload, { transaction });
    return oldCompanyData;
  } catch (error) {
    throw error;
  }
};

self.getUserAlumniAndCompany = async (query, requestedRoles = []) => {
  const includeRoles = {
    association: 'roles',
    through: { attributes: [] },
  };

  if (requestedRoles.length > 0) {
    includeRoles.where = {
      role_name: {
        [Op.in]: requestedRoles,
      },
    };
  }

  const { rows: getUsers, count } = await User.findAndCountAll({
    where: {
      ...getUserStatusCondition(query.status),
      ...searchCondition(query.search, ['username', 'first_name', 'last_name', 'email']),
    },
    include: [
      includeRoles,
      { association: 'alumni' },
      { association: 'company' },
    ],
    order: [['createdAt', 'DESC']],
    distinct: true,
    ...getPagination(query),
  });

  let result = [];

  for (let user of getUsers) {
    result.push({
      id: user.id,
      username: user.username,
      first_name: user.first_name,
      last_name: user.last_name,
      phone: user.phone,
      email: user.email,
      role: user.roles[0].role_name,
      alumni: user.alumni,
      company: user.company,
    });
  }

  return { rows: result, count };
};

self.getUserAlumni = async (query) => {
  const { rows: getUsers, count } = await User.findAndCountAll({
    where: {
      deletedAt: null,
      ...searchCondition(query.search, ['username', 'first_name', 'last_name', 'email']),
    },
    include: [
      {
        association: 'roles',
        through: { attributes: [] },
        where: { role_name: 'Alumni' },
      },
      {
        association: 'alumni',
      },
    ],
    order: [['createdAt', 'DESC']],
    distinct: true,
    ...getPagination(query),
  });

  let result = [];

  for (let user of getUsers) {
    result.push({
      id: user.id,
      username: user.username,
      first_name: user.first_name,
      last_name: user.last_name,
      phone: user.phone,
      email: user.email,
      role: user.roles[0].role_name,
      alumni: user.alumni,
      company: user.company,
    });
  }

  return { rows: result, count };
};

self.softDeleteUser = async (id, transaction) => {
  const findUser = await User.findByPk(id, { transaction });

  await findUser.update({ deletedAt: new Date() }, { transaction });

  return findUser;
};

self.activateUser = async (user, targetUser, transaction) => {
  await targetUser.update({ deletedAt: null }, { transaction });

  await createUserActivity(
    {
      user_id: user.id,
      activity_name: `${user.username} reactivated a user at ${new Date()}`,
    },
    transaction
  );

  return targetUser;
};

self.getUserActivities = async (id, query, transaction) => {
  return await UserActivity.findAndCountAll({
    where: {
      user_id: id,
      deletedAt: null
    },
    order: [['createdAt', 'DESC']],
    ...getPagination(query),
    transaction,
  });
};

self.softDeleteUserActivity = async (id, transaction) => {
  const findUserActivity = await UserActivity.findByPk(id, { transaction });

  await findUserActivity.update({ deletedAt: new Date() }, { transaction });

  return findUserActivity;
};

module.exports = self;
