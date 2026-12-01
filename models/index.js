'use strict';

// Explicit imports keep Sequelize's PostgreSQL driver and model factories
// visible to serverless file tracing.
const Sequelize = require('sequelize');
const pg = require('pg');
const configurations = require('../config/config');
const factories = [
  require('./Alumni'),
  require('./Announcement'),
  require('./Apply'),
  require('./ApplyDocument'),
  require('./Category'),
  require('./Certification'),
  require('./Company'),
  require('./Document'),
  require('./Education'),
  require('./Event'),
  require('./EventParticipant'),
  require('./Expertise'),
  require('./Job'),
  require('./JobQuestion'),
  require('./Notification'),
  require('./OrganizationExperience'),
  require('./Role'),
  require('./User'),
  require('./UserActivity'),
  require('./UserAnswer'),
  require('./UserPasswordReset'),
  require('./UserRole'),
  require('./WorkExperience'),
  require('./jobwishlist'),
];

const env = process.env.NODE_ENV || 'development';
const config = { ...configurations[env], dialectModule: pg };
const db = {};
const sequelize = config.use_env_variable
  ? new Sequelize(process.env[config.use_env_variable], config)
  : new Sequelize(config.database, config.username, config.password, config);

for (const factory of factories) {
  const model = factory(sequelize, Sequelize.DataTypes);
  db[model.name] = model;
}

for (const model of Object.values(db)) {
  if (model.associate) model.associate(db);
}

db.sequelize = sequelize;
module.exports = db;
