const { getStatistics } = require('../services/DashboardService');

let self = {};

self.getStatistics = async (req, res, next) => {
  try {
    const result = await getStatistics(req.user);
    res.sendSuccess(result, 'Dashboard statistics fetched successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = self;
