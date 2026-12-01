const multer = require("multer");
const path = require("path");
const storage = require("../services/StorageService");
const { MAX_FILE_SIZE } = storage;

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

const ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".pdf",
  ".xls",
  ".xlsx",
];

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (
    !ALLOWED_MIME_TYPES.includes(file.mimetype) ||
    !ALLOWED_EXTENSIONS.includes(ext)
  ) {
    const error = new Error("Validation error");
    error.status = 422;
    error.errors = [
      { msg: "File type is not allowed", path: file.fieldname, location: "body" },
    ];
    return cb(error);
  }

  cb(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter,
});

const save = async (scope, buffer, name, req) => {
  const file = await storage.write(scope, buffer, name);
  if (req?.onRollback) req.onRollback(() => storage.remove(scope, file));
  return file;
};
const saveFile = async (buffer, originalname, req) => {
  const name = await save('public', buffer, originalname, req);
  const origin = process.env.PUBLIC_API_ORIGIN || `${req.protocol}://${req.get('host')}`;
  return `${origin.replace(/\/$/, '')}/uploads/${name}`;
};
const deleteFileByUrl = async url => {
  const name = url?.split('/uploads/')[1];
  if (name) await storage.remove('public', name);
};
const savePrivateFile = (buffer, name, req) => save('private', buffer, name, req);
const deletePrivateFile = name => storage.remove('private', name);
const readPrivateFile = name => storage.read('private', name);
module.exports = { upload, saveFile, deleteFileByUrl, savePrivateFile, deletePrivateFile, readPrivateFile };
