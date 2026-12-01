const { User } = require('../models');
const { decodedRefreshToken, decodedAccessToken } = require('../utils/JWT');
const HttpError = require('../utils/HttpError');

// Cookie is sufficient to restore a browser session after a full page reload.
// Old clients may still supply an access token; if provided, it must match.
function createRefreshAuthentication({ findUser, verifyRefresh, verifyAccess }) {
  return async function authenticateRefresh(req, res, next) {
    try {
      const cookie = req.cookies?.refreshToken;
      if (!cookie) throw HttpError.unauthorized('Session expired');
      let id;
      try {
        id = verifyRefresh(cookie)?.data?.id;
        const authorization = req.get('Authorization');
        if (authorization) {
          const access = /^Bearer\s+(\S+)$/i.exec(authorization)?.[1];
          if (!access || verifyAccess(access, { ignoreExpiration: true })?.data?.id !== id) {
            throw HttpError.unauthorized('Invalid session');
          }
        }
        if (!id) throw HttpError.unauthorized('Invalid session');
      } catch {
        throw HttpError.unauthorized('Invalid or expired session');
      }
      const user = await findUser(id);
      if (!user || !user.roles?.[0]?.role_name) throw HttpError.unauthorized('Session expired');
      req.refreshUser = {
        id: user.id,
        username: user.username,
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone,
        email: user.email,
        role: user.roles[0].role_name,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}

const authenticateRefresh = createRefreshAuthentication({
  findUser: (id) => User.findOne({
    where: { id, deletedAt: null },
    include: [{ association: 'roles', through: { attributes: [] } }],
  }),
  verifyRefresh: decodedRefreshToken,
  verifyAccess: decodedAccessToken,
});

module.exports = { authenticateRefresh, createRefreshAuthentication };
