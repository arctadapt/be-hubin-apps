const {
  getAlumniList,
  getAlumniById,
  createAlumni,
  updateAlumni,
  deleteAlumni,
} = require('../services/AlumniMasterService');
const { getPaginationMeta } = require('../utils/Pagination');

let self = {};

self.getAlumniList = async (req, res, next) => {
  try {
    const { rows, count } = await getAlumniList(req.query);
    res.sendSuccess(rows, 'Alumni fetched successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
};

self.getAlumniById = async (req, res, next) => {
  try {
    const result = await getAlumniById(req.params.id);
    res.sendSuccess(result, 'Alumni fetched successfully');
  } catch (error) {
    next(error);
  }
};

self.createAlumni = async (req, res, next) => {
  try {
    const result = await createAlumni(req.user, req.body, req.transaction);
    res.sendSuccess(result, 'Alumni created successfully', 201);
  } catch (error) {
    next(error);
  }
};

self.updateAlumni = async (req, res, next) => {
  try {
    const result = await updateAlumni(req.user, req.alumni, req.body, req.transaction);
    res.sendSuccess(result, 'Alumni updated successfully');
  } catch (error) {
    next(error);
  }
};

self.deleteAlumni = async (req, res, next) => {
  try {
    const result = await deleteAlumni(req.user, req.alumni, req.transaction);
    res.sendSuccess(result, 'Alumni deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = self;
