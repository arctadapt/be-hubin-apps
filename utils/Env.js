const REQUIRED_VARIABLES = [
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'DB_USERNAME',
  'DB_PASSWORD',
  'DB_NAME',
];

// Gagal cepat saat startup agar kesalahan konfigurasi tidak baru terlihat saat ada request.
const validateEnv = (env = process.env) => {
  const missing = REQUIRED_VARIABLES.filter((name) => !env[name] && !(env.DATABASE_URL && name.startsWith("DB_")));
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (env.VERCEL && (!env.BLOB_READ_WRITE_TOKEN || !env.DATABASE_URL)) {
    throw new Error('Vercel requires DATABASE_URL and BLOB_READ_WRITE_TOKEN');
  }

  if (env.NODE_ENV === 'production' && env.JWT_SECRET === env.JWT_REFRESH_SECRET) {
    throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be different in production');
  }
};

module.exports = { validateEnv };
