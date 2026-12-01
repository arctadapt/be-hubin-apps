require('dotenv').config();

const { validateEnv } = require('./utils/Env');
validateEnv();

const app = require('./app');
const { sequelize } = require('./models');
const loggers = require('./utils/Loggers');

const port = process.env.PORT || 3001;

const server = app.listen(port, () => {
  loggers.info(`Server listening on port ${port}`);
});

// Hentikan request baru, tunggu yang berjalan selesai, lalu tutup koneksi database
const shutdown = (signal) => {
  loggers.info(`${signal} received, shutting down`);

  server.close(async () => {
    await sequelize.close();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10000).unref();
};

['SIGTERM', 'SIGINT'].forEach((signal) => process.on(signal, () => shutdown(signal)));
