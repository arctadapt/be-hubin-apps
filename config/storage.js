const path = require('path');

// Lokasi penyimpanan dokumen. Di production arahkan UPLOAD_ROOT ke volume persisten
// (lihat docker-compose.yml) agar file tidak hilang saat container dibuat ulang.
const uploadRoot = process.env.UPLOAD_ROOT || path.join(__dirname, '..');

module.exports = {
  publicUploadDir: path.join(uploadRoot, 'public/uploads'),
  privateUploadDir: path.join(uploadRoot, 'private/uploads'),
};
