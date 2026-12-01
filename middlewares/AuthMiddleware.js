const { User } = require('../models');
const { decodedAccessToken } = require('../utils/JWT');
const HttpError = require('../utils/HttpError');

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

let self = {};

const verifyAccessToken = (header) => {
  const token = BEARER_PATTERN.exec(header || '')?.[1];
  if (!token) throw HttpError.unauthorized('Access denied');

  try {
    return decodedAccessToken(token);
  } catch {
    throw HttpError.unauthorized('Invalid or expired token');
  }
};

// Token valid saja tidak cukup: akun harus masih aktif (belum dihapus) di database.
// Role juga diambil dari database agar perubahan role langsung berlaku.
self.authenticate = async (req, res, next) => {
  try {
    const decoded = verifyAccessToken(req.header('Authorization'));
    const userId = decoded?.data?.id;
    if (!userId) throw HttpError.unauthorized('Invalid or expired token');

    const user = await User.findOne({
      where: { id: userId, deletedAt: null },
      include: [{ association: 'roles', through: { attributes: [] } }],
    });
    if (!user) throw HttpError.unauthorized('Invalid or expired token');

    req.user = {
      id: user.id,
      username: user.username,
      first_name: user.first_name,
      last_name: user.last_name,
      phone: user.phone,
      email: user.email,
      role: user.roles?.[0]?.role_name,
    };

    next();
  } catch (error) {
    next(error);
  }
};

self.authorize = (roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) return next(HttpError.forbidden());

  next();
};

module.exports = self;
