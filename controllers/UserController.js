const {
  createHubin,
  insertUserCompany,
  updateCompany,
  getUserAlumniAndCompany,
  getUserAlumni,
  softDeleteUser,
  activateUser,
  getUserActivities,
  softDeleteUserActivity,
} = require('../services/UserService');
const { saveFile, deleteFileByUrl } = require('../middlewares/UploadFileMiddleware');
const { createUserActivity } = require('../services/UserActivityService');
const { getPaginationMeta } = require('../utils/Pagination');
const HttpError = require('../utils/HttpError');

let self = {};

self.createHubin = async (req, res, next) => {
  try {
    const result = await createHubin(req.user, req.body, req.transaction);

    res.sendSuccess(result, 'Hubin created successfully', 201);
  } catch (error) {
    next(error);
  }
};

self.createUserCompany = async (req, res, next) => {
  try {
    const company_logo = await saveFile(req.file.buffer, req.file.originalname, req);

    const result = await insertUserCompany(
      req.user,
      { ...req.body, company_logo },
      req.transaction
    );

    res.sendSuccess(result, 'User Company created successfully', 201);
  } catch (error) {
    next(error);
  }
};

self.updateCompany = async (req, res, next) => {
  try {
    const oldCompanyData = req.oldCompanyData;

    let company_logo;

    if (req.file) {
      company_logo = await saveFile(req.file.buffer, req.file.originalname, req);
    }

    const previousLogo = oldCompanyData.company_logo;

    const result = await updateCompany(
      oldCompanyData,
      { ...req.body, company_logo },
      req.transaction
    );

    await createUserActivity(
      {
        user_id: req.user.id,
        activity_name: `${req.user.username} updated company at ${new Date()}`,
      },
      req.transaction
    );

    // File lama baru dihapus setelah perubahan database ter-commit
    if (req.file) req.afterCommit(() => deleteFileByUrl(previousLogo));

    res.sendSuccess(result, 'Company updated successfully');
  } catch (error) {
    next(error);
  }
};

self.getUsers = async (req, res, next) => {
  try {
    const userRole = req.user.role;
    const requestedRoles = req.query.roles ? req.query.roles.split(',') : [];

    const isAdmin = userRole === 'Admin';

    const { rows, count } = isAdmin
      ? await getUserAlumniAndCompany(req.query, requestedRoles)
      : await getUserAlumni(req.query);

    res.sendSuccess(rows, 'Users fetched successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
};

self.deleteUser = async (req, res, next) => {
  try {
    const result = await softDeleteUser(req.params.id, req.transaction);

    await createUserActivity(
      {
        user_id: req.user.id,
        activity_name: `${req.user.username} deleted a user at ${new Date()}`,
      },
      req.transaction
    );

    res.sendSuccess(result, 'User deleted successfully');
  } catch (error) {
    next(error);
  }
};

self.activateUser = async (req, res, next) => {
  try {
    const result = await activateUser(req.user, req.targetUser, req.transaction);

    res.sendSuccess(result, 'User activated successfully');
  } catch (error) {
    next(error);
  }
};

self.getUserActivities = async (req, res, next) => {
  const userId = req.params.id;
  if (!userId) return next(HttpError.notFound('param id is required'));

  try {
    const { rows, count } = await getUserActivities(userId, req.query, req.transaction);

    if (!count) return next(HttpError.notFound('User activities not found'));

    res.sendSuccess(rows, 'User activities fetched successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
};

self.deleteUserActivity = async (req, res, next) => {
  try {
    const result = await softDeleteUserActivity(req.params.id, req.transaction);

    await createUserActivity(
      {
        user_id: req.user.id,
        activity_name: `${req.user.username} deleted a user activity at ${new Date()}`,
      },
      req.transaction
    );

    res.sendSuccess(result, 'User activity deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = self;
