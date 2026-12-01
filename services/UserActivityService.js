const { UserActivity } = require('../models');

let self = {};

self.createUserActivity = async (payload, transaction) => {
    return await UserActivity.create(payload, { transaction });
};

module.exports = self;
