// Konfigurasi koneksi database untuk aplikasi (models/index.js) dan sequelize-cli (.sequelizerc).
// Semua nilai dibaca dari environment variable, tidak ada lagi file config.json yang harus dibuat manual.
require('dotenv').config();

const baseConfig = {
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  dialect: 'postgres',
  logging: false,
};

module.exports = {
  development: baseConfig,
  test: {
    ...baseConfig,
    database: process.env.DB_NAME_TEST || `${process.env.DB_NAME}_test`,
  },
  production: {
    ...baseConfig,
    ...(process.env.DATABASE_URL ? { use_env_variable: "DATABASE_URL" } : {}),
    pool: { max: 3, min: 0, acquire: 30000, idle: 10000 },
    dialectOptions: (process.env.DB_SSL === 'true' || process.env.DATABASE_URL)
      ? { ssl: { require: true, rejectUnauthorized: true } }
      : {},
  },
};
