const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const { publicUploadDir, privateUploadDir } = require('../config/storage');
const HttpError = require('../utils/HttpError');
const loggers = require('../utils/Loggers');
const MAX_FILE_SIZE = 4 * 1024 * 1024;
const IMAGE_TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const validName = name => typeof name === 'string' && /^[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp|pdf|xlsx?)$/i.test(name);
const dirFor = scope => scope === 'public' ? publicUploadDir : privateUploadDir;
const keyFor = (scope, name) => {
  if (!['public', 'private'].includes(scope) || !validName(name)) throw HttpError.notFound('File not found');
  return `hubin/${scope}/${name}`;
};
const cloud = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const sdk = () => import('@vercel/blob');
async function write(scope, buffer, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const name = `${randomUUID()}${ext}`;
  const key = keyFor(scope, name);
  if (scope === 'public' && !IMAGE_TYPES[ext]) throw HttpError.badRequest('Unsupported public file');
  if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > MAX_FILE_SIZE) throw HttpError.badRequest('Invalid file size');
  if (cloud()) {
    const { put } = await sdk();
    await put(key, buffer, { access: 'private', addRandomSuffix: false, contentType: IMAGE_TYPES[ext] || 'application/pdf' });
  } else {
    if (process.env.VERCEL) throw new Error('Blob storage is not configured');
    await fs.mkdir(dirFor(scope), { recursive: true });
    await fs.writeFile(path.join(dirFor(scope), name), buffer, { flag: 'wx' });
  }
  return name;
}
async function read(scope, name) {
  const key = keyFor(scope, name);
  if (cloud()) {
    const { get } = await sdk();
    const result = await get(key, { access: 'private' });
    if (!result || result.statusCode !== 200 || !result.stream) throw HttpError.notFound('File not found');
    return Buffer.from(await new Response(result.stream).arrayBuffer());
  }
  if (process.env.VERCEL) throw new Error('Blob storage is not configured');
  try { return await fs.readFile(path.join(dirFor(scope), name)); }
  catch (error) { if (error.code === 'ENOENT') throw HttpError.notFound('File not found'); throw error; }
}
async function remove(scope, name) {
  try {
    const key = keyFor(scope, name);
    if (cloud()) { const { del } = await sdk(); await del(key); }
    else if (!process.env.VERCEL) await fs.rm(path.join(dirFor(scope), name), { force: true });
  } catch (error) { loggers.error('Storage cleanup failed', { error: error.message }); }
}
async function servePublicFile(req, res, next) {
  try {
    const name = req.params.file;
    const mime = IMAGE_TYPES[path.extname(name).toLowerCase()];
    if (!mime || !validName(name)) throw HttpError.notFound('File not found');
    const file = await read('public', name);
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    res.set('Cache-Control', 'public, max-age=3600');
    res.type(mime).send(file);
  } catch (error) { next(error); }
}
module.exports = { write, read, remove, servePublicFile, keyFor, validName, MAX_FILE_SIZE };
