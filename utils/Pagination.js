const { Op } = require('sequelize');

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

let self = {};

// Pagination selalu aktif: page default 1 dan limit default 10
self.getPagination = (query) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(query.limit) || DEFAULT_LIMIT, 1),
    MAX_LIMIT
  );

  return { limit, offset: (page - 1) * limit };
};

self.getPaginationMeta = (query, total) => {
  const { limit, offset } = self.getPagination(query);

  return {
    page: offset / limit + 1,
    limit,
    total,
    total_pages: Math.ceil(total / limit),
  };
};

self.searchCondition = (search, fields) => {
  if (!search) return {};

  return {
    [Op.or]: fields.map((field) => ({ [field]: { [Op.iLike]: `%${search}%` } })),
  };
};

module.exports = self;
