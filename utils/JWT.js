const jwt = require('jsonwebtoken');

let self = {};

self.generateAccessToken = (payload) => {
  return jwt.sign({ data: payload }, process.env.JWT_SECRET, {
    expiresIn: '12h',
  });
};

self.generateRefreshToken = (payload) => {
  return jwt.sign({ data: payload }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: '1d',
  });
};

self.decodedAccessToken = (token, options) => {
  return jwt.verify(token, process.env.JWT_SECRET, options);
};

self.decodedRefreshToken = (token, options) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET, options);
};

module.exports = self;
