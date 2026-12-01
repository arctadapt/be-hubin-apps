// Spesifikasi OpenAPI 3.0 Hubin Apps. Daftar endpoint disusun per modul pada tabel di bawah;
// helper `endpoint` menghasilkan operasi lengkap dengan response standar.

const ROLES = ['Admin', 'Hubin', 'Company', 'Alumni'];

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const bodyRef = (name, contentType = 'application/json') => ({
  required: true,
  content: { [contentType]: { schema: ref(name) } },
});

const STANDARD_ERRORS = {
  401: { $ref: '#/components/responses/Unauthorized' },
  403: { $ref: '#/components/responses/Forbidden' },
  404: { $ref: '#/components/responses/NotFound' },
  409: { $ref: '#/components/responses/Conflict' },
  422: { $ref: '#/components/responses/ValidationError' },
  429: { $ref: '#/components/responses/TooManyRequests' },
  500: { $ref: '#/components/responses/InternalError' },
};

const extractPathParams = (path) =>
  [...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({
    name,
    in: 'path',
    required: true,
    schema: { type: 'string', format: name === 'token' ? undefined : 'uuid' },
  }));

const LIST_PARAMS = [
  { $ref: '#/components/parameters/Page' },
  { $ref: '#/components/parameters/Limit' },
];

const buildResponses = ({ status = 200, auth, hasBody, hasPathParams, binary }) => {
  const responses = {
    [status]: {
      description: 'Success',
      content: binary
        ? { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } }
        : { 'application/json': { schema: ref('SuccessResponse') } },
    },
    429: STANDARD_ERRORS[429],
    500: STANDARD_ERRORS[500],
  };

  if (auth) {
    responses[401] = STANDARD_ERRORS[401];
    responses[403] = STANDARD_ERRORS[403];
  }
  if (hasBody) responses[422] = STANDARD_ERRORS[422];
  if (hasPathParams) responses[404] = STANDARD_ERRORS[404];

  return responses;
};

// roles: undefined = publik, [] = semua role yang login, [..] = daftar role yang diizinkan
const endpoint = ({
  method, path, tag, summary, roles, body, contentType, status, list, query = [], conflict, binary,
}) => {
  const auth = roles !== undefined;
  const pathParams = extractPathParams(path);
  const responses = buildResponses({
    status, auth, hasBody: Boolean(body) || query.length > 0, hasPathParams: pathParams.length > 0, binary,
  });
  if (conflict) responses[409] = STANDARD_ERRORS[409];

  const allowed = roles && roles.length ? roles : ROLES;
  return {
    path,
    method,
    operation: {
      tags: [tag],
      summary,
      description: auth ? `Role yang diizinkan: ${allowed.join(', ')}` : 'Endpoint publik',
      security: auth ? [{ bearerAuth: [] }] : [],
      parameters: [...pathParams, ...(list ? LIST_PARAMS : []), ...query],
      ...(body ? { requestBody: bodyRef(body, contentType) } : {}),
      responses,
    },
  };
};

const search = { name: 'search', in: 'query', schema: { type: 'string' } };
const boolQuery = (name) => ({ name, in: 'query', schema: { type: 'boolean' } });
const uuidQuery = (name) => ({ name, in: 'query', schema: { type: 'string', format: 'uuid' } });

const MULTIPART = 'multipart/form-data';
const A = ['Admin'];
const AH = ['Admin', 'Hubin'];
const H = ['Hubin'];
const C = ['Company'];
const AL = ['Alumni'];

const ENDPOINTS = [
  // Auth
  { method: 'post', path: '/auth/login', tag: 'Auth', summary: 'Login', body: 'LoginRequest' },
  { method: 'post', path: '/auth/refresh-token', tag: 'Auth', summary: 'Perbarui access token (membutuhkan cookie refreshToken)' },
  { method: 'get', path: '/auth/profile', tag: 'Auth', summary: 'Profil user yang sedang login', roles: [] },
  { method: 'post', path: '/auth/logout', tag: 'Auth', summary: 'Logout', roles: [] },
  { method: 'put', path: '/auth/update-user', tag: 'Auth', summary: 'Ubah profil sendiri', roles: [], body: 'GenericBody' },
  { method: 'post', path: '/auth/register', tag: 'Auth', summary: 'Registrasi alumni (NISN harus terdaftar di master data)', body: 'RegisterRequest', status: 201 },
  { method: 'post', path: '/auth/forgot-password', tag: 'Auth', summary: 'Kirim OTP reset password ke email', body: 'ForgotPasswordRequest' },
  { method: 'get', path: '/auth/validate-token/{token}', tag: 'Auth', summary: 'Validasi token reset password' },
  { method: 'post', path: '/auth/check-token-pin/{token}', tag: 'Auth', summary: 'Validasi OTP reset password', body: 'OtpRequest' },
  { method: 'post', path: '/auth/reset-password/{token}', tag: 'Auth', summary: 'Reset password', body: 'ResetPasswordRequest' },
  { method: 'post', path: '/auth/upload-alumni', tag: 'Alumni Master', summary: 'Import master alumni dari Excel', roles: AH, body: 'FileUpload', contentType: MULTIPART, status: 201 },
  { method: 'post', path: '/auth/create-alumni', tag: 'Alumni Master', summary: 'Tambah master alumni (endpoint lama, gunakan /alumni-master)', roles: AH, body: 'AlumniMasterRequest', status: 201 },
  { method: 'delete', path: '/auth/alumni/{id}', tag: 'Alumni Master', summary: 'Hapus master alumni (endpoint lama, gunakan /alumni-master)', roles: AH },

  // Dashboard & Notification
  { method: 'get', path: '/dashboard/statistics', tag: 'Dashboard', summary: 'Statistik dashboard sesuai role user', roles: [] },
  { method: 'get', path: '/notification', tag: 'Notification', summary: 'Daftar notifikasi milik sendiri', roles: [], list: true, query: [boolQuery('is_read')] },
  { method: 'get', path: '/notification/unread-count', tag: 'Notification', summary: 'Jumlah notifikasi belum dibaca', roles: [] },
  { method: 'put', path: '/notification/read-all', tag: 'Notification', summary: 'Tandai semua notifikasi sudah dibaca', roles: [] },
  { method: 'put', path: '/notification/{id}/read', tag: 'Notification', summary: 'Tandai satu notifikasi sudah dibaca', roles: [] },
  { method: 'delete', path: '/notification/{id}', tag: 'Notification', summary: 'Hapus notifikasi', roles: [] },

  // User
  { method: 'get', path: '/user', tag: 'User', summary: 'Daftar user (Admin dapat memfilter status akun)', roles: AH, list: true, query: [search, { name: 'roles', in: 'query', schema: { type: 'string' }, description: 'Daftar role dipisah koma (Admin)' }, { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'deleted', 'all'] } }] },
  { method: 'post', path: '/user/hubin', tag: 'User', summary: 'Buat akun Hubin', roles: A, body: 'GenericBody', status: 201 },
  { method: 'post', path: '/user/company', tag: 'User', summary: 'Buat akun Company', roles: A, body: 'CompanyForm', contentType: MULTIPART, status: 201 },
  { method: 'put', path: '/user/company/{id}', tag: 'User', summary: 'Ubah data Company', roles: A, body: 'CompanyForm', contentType: MULTIPART },
  { method: 'put', path: '/user/{id}/activate', tag: 'User', summary: 'Aktifkan kembali akun yang dihapus', roles: A },
  { method: 'delete', path: '/user/{id}', tag: 'User', summary: 'Hapus (soft delete) akun', roles: A },
  { method: 'get', path: '/user/activities/{id}', tag: 'User', summary: 'Riwayat aktivitas user', roles: A, list: true },
  { method: 'delete', path: '/user/activity/{id}', tag: 'User', summary: 'Hapus riwayat aktivitas', roles: A },

  // Alumni master
  { method: 'get', path: '/alumni-master', tag: 'Alumni Master', summary: 'Daftar master alumni', roles: AH, list: true, query: [search, { name: 'major', in: 'query', schema: { type: 'string' } }, boolQuery('is_registered')] },
  { method: 'get', path: '/alumni-master/{id}', tag: 'Alumni Master', summary: 'Detail master alumni', roles: AH },
  { method: 'post', path: '/alumni-master', tag: 'Alumni Master', summary: 'Tambah master alumni', roles: AH, body: 'AlumniMasterRequest', status: 201 },
  { method: 'put', path: '/alumni-master/{id}', tag: 'Alumni Master', summary: 'Ubah master alumni', roles: AH, body: 'AlumniMasterRequest' },
  { method: 'delete', path: '/alumni-master/{id}', tag: 'Alumni Master', summary: 'Hapus master alumni (ditolak jika terhubung ke akun aktif)', roles: AH, conflict: true },

  // Alumni profile
  { method: 'get', path: '/alumni/me', tag: 'Alumni Profile', summary: 'Profil lengkap alumni (data CV)', roles: AL },
  ...['expertise', 'education', 'certification', 'work-experience', 'organization-experience'].flatMap((name) => [
    { method: 'post', path: `/alumni/${name}`, tag: 'Alumni Profile', summary: `Tambah ${name}`, roles: AL, body: 'GenericBody', status: 201 },
    { method: 'put', path: `/alumni/${name}/{id}`, tag: 'Alumni Profile', summary: `Ubah ${name}`, roles: AL, body: 'GenericBody' },
    { method: 'delete', path: `/alumni/${name}/{id}`, tag: 'Alumni Profile', summary: `Hapus ${name}`, roles: AL },
  ]),
  { method: 'post', path: '/alumni/document', tag: 'Document', summary: 'Upload dokumen', roles: AL, body: 'DocumentForm', contentType: MULTIPART, status: 201 },
  { method: 'put', path: '/alumni/document/{id}', tag: 'Document', summary: 'Ganti file / tipe dokumen', roles: AL, body: 'DocumentForm', contentType: MULTIPART },
  { method: 'get', path: '/alumni/document/{id}/file', tag: 'Document', summary: 'Unduh file dokumen (pemilik, Admin, Hubin, atau Company pelamar)', roles: [], binary: true },
  { method: 'delete', path: '/alumni/document/{id}', tag: 'Document', summary: 'Hapus dokumen', roles: AL },

  // Company
  { method: 'get', path: '/company/{id}', tag: 'Company', summary: 'Profil Company sendiri', roles: C },
  { method: 'put', path: '/company/{id}', tag: 'Company', summary: 'Ubah profil Company', roles: C, body: 'CompanyForm', contentType: MULTIPART },

  // Event
  { method: 'post', path: '/event', tag: 'Event', summary: 'Buat event', roles: H, body: 'EventForm', contentType: MULTIPART, status: 201 },
  { method: 'get', path: '/event', tag: 'Event', summary: 'Daftar event', roles: ['Hubin', 'Alumni'], list: true, query: [search] },
  { method: 'put', path: '/event/{id}', tag: 'Event', summary: 'Ubah event', roles: H, body: 'EventForm', contentType: MULTIPART },
  { method: 'delete', path: '/event/{id}', tag: 'Event', summary: 'Hapus event', roles: H },
  { method: 'post', path: '/event/participant', tag: 'Event', summary: 'Alumni mengikuti event', roles: AL, body: 'GenericBody', status: 201 },
  { method: 'get', path: '/event/participated', tag: 'Event', summary: 'Event yang diikuti alumni', roles: AL },
  { method: 'get', path: '/event/{id}/participant', tag: 'Event', summary: 'Peserta event', roles: H, list: true },
  { method: 'put', path: '/event/{eventId}/participant/{userId}', tag: 'Event', summary: 'Ubah presensi peserta', roles: H, body: 'GenericBody' },
  { method: 'delete', path: '/event/{eventId}/participant/{userId}', tag: 'Event', summary: 'Hapus peserta event', roles: H },

  // Announcement
  { method: 'post', path: '/announcement', tag: 'Announcement', summary: 'Buat pengumuman', roles: A, body: 'AnnouncementForm', contentType: MULTIPART, status: 201 },
  { method: 'get', path: '/announcement', tag: 'Announcement', summary: 'Daftar pengumuman', roles: ['Admin', 'Alumni'], list: true, query: [search] },
  { method: 'get', path: '/announcement/{id}', tag: 'Announcement', summary: 'Detail pengumuman', roles: ['Admin', 'Alumni'] },
  { method: 'put', path: '/announcement/{id}', tag: 'Announcement', summary: 'Ubah pengumuman', roles: A, body: 'AnnouncementForm', contentType: MULTIPART },
  { method: 'delete', path: '/announcement/{id}', tag: 'Announcement', summary: 'Hapus pengumuman', roles: A },

  // Loker
  { method: 'get', path: '/loker/category', tag: 'Loker', summary: 'Daftar kategori lowongan', roles: ['Admin', 'Company', 'Alumni'], list: true, query: [search] },
  { method: 'get', path: '/loker/category/{id}', tag: 'Loker', summary: 'Detail kategori', roles: ['Admin', 'Company', 'Alumni'] },
  { method: 'post', path: '/loker/category', tag: 'Loker', summary: 'Buat kategori', roles: A, body: 'GenericBody', status: 201 },
  { method: 'put', path: '/loker/category/{id}', tag: 'Loker', summary: 'Ubah kategori', roles: A, body: 'GenericBody' },
  { method: 'delete', path: '/loker/category/{id}', tag: 'Loker', summary: 'Hapus kategori', roles: A },
  { method: 'get', path: '/loker/job', tag: 'Loker', summary: 'Daftar lowongan', roles: ['Admin', 'Company', 'Alumni'], list: true, query: [search, uuidQuery('category_id'), uuidQuery('company_id'), { name: 'placement', in: 'query', schema: { type: 'string', enum: ['on_site', 'remote'] } }, boolQuery('is_active')] },
  { method: 'get', path: '/loker/job/{id}', tag: 'Loker', summary: 'Detail lowongan', roles: ['Admin', 'Company', 'Alumni'] },
  { method: 'post', path: '/loker/job', tag: 'Loker', summary: 'Buat lowongan', roles: C, body: 'GenericBody', status: 201 },
  { method: 'put', path: '/loker/job/{id}', tag: 'Loker', summary: 'Ubah lowongan', roles: C, body: 'GenericBody' },
  { method: 'delete', path: '/loker/job/{id}', tag: 'Loker', summary: 'Hapus lowongan', roles: C },
  { method: 'post', path: '/loker/job/{jobId}/question', tag: 'Loker', summary: 'Tambah pertanyaan lowongan', roles: C, body: 'GenericBody', status: 201 },
  { method: 'put', path: '/loker/job/{jobId}/question/{id}', tag: 'Loker', summary: 'Ubah pertanyaan lowongan', roles: C, body: 'GenericBody' },
  { method: 'delete', path: '/loker/job/{jobId}/question/{id}', tag: 'Loker', summary: 'Hapus pertanyaan lowongan', roles: C },
  { method: 'post', path: '/loker/apply', tag: 'Apply', summary: 'Kirim lamaran (satu lamaran aktif per lowongan)', roles: AL, body: 'ApplyRequest', status: 201, conflict: true },
  { method: 'get', path: '/loker/apply', tag: 'Apply', summary: 'Lamaran milik alumni', roles: AL, list: true },
  { method: 'get', path: '/loker/apply/job/{id}', tag: 'Apply', summary: 'Pelamar pada lowongan milik Company', roles: C, list: true },
  { method: 'get', path: '/loker/apply/{jobId}/{userId}', tag: 'Apply', summary: 'Detail pelamar beserta data CV', roles: C },
  { method: 'put', path: '/loker/apply/{id}/status', tag: 'Apply', summary: 'Ubah status lamaran (memicu notifikasi ke pelamar)', roles: C, body: 'ApplyStatusRequest', conflict: true },
  { method: 'delete', path: '/loker/apply/answer/{applyId}/{questionId}', tag: 'Apply', summary: 'Hapus jawaban lamaran', roles: AL },
  { method: 'delete', path: '/loker/apply/document/{applyId}/{documentId}', tag: 'Apply', summary: 'Lepas dokumen dari lamaran', roles: AL },
  { method: 'delete', path: '/loker/apply/{id}', tag: 'Apply', summary: 'Batalkan lamaran', roles: AL },
  { method: 'post', path: '/loker/wishlist', tag: 'Wishlist', summary: 'Tambah/hapus lowongan dari wishlist (toggle)', roles: AL, body: 'WishlistRequest' },
  { method: 'get', path: '/loker/wishlist', tag: 'Wishlist', summary: 'Daftar wishlist', roles: AL, list: true },
];

const object = (properties, required = []) => ({ type: 'object', properties, required });
const str = (extra = {}) => ({ type: 'string', ...extra });
const file = { type: 'string', format: 'binary' };

const schemas = {
  SuccessResponse: object({
    status: { type: 'integer', example: 200 },
    message: str({ example: 'Success' }),
    data: { description: 'Payload response (objek atau array)' },
    meta: ref('PaginationMeta'),
  }),
  ErrorResponse: object({
    status: { type: 'integer', example: 422 },
    message: str({ example: 'Validation error' }),
    data: { type: 'array', items: {}, example: [] },
    errors: { type: 'array', items: object({ msg: str(), path: str(), location: str() }) },
  }),
  PaginationMeta: object({
    page: { type: 'integer' },
    limit: { type: 'integer' },
    total: { type: 'integer' },
    total_pages: { type: 'integer' },
  }),
  GenericBody: { type: 'object', additionalProperties: true, description: 'Field mengikuti aturan validasi pada modul terkait' },
  LoginRequest: object({ email: str({ format: 'email' }), password: str({ minLength: 6 }) }, ['email', 'password']),
  RegisterRequest: object({
    nisn: str(), username: str(), first_name: str(), last_name: str(),
    phone: str(), email: str({ format: 'email' }), password: str({ minLength: 6 }),
  }, ['nisn', 'username', 'email', 'password']),
  ForgotPasswordRequest: object({ email: str({ format: 'email' }) }, ['email']),
  OtpRequest: object({ otp: str() }, ['otp']),
  ResetPasswordRequest: object({ otp: str(), newPassword: str({ minLength: 6 }) }, ['otp', 'newPassword']),
  AlumniMasterRequest: object({
    full_name: str(), nisn: str({ minLength: 10, maxLength: 10 }), major: str(),
    start_date: str({ format: 'date' }), end_date: str({ format: 'date' }),
  }, ['full_name', 'nisn', 'major', 'start_date', 'end_date']),
  FileUpload: object({ file: file }, ['file']),
  DocumentForm: object({ file, type: str() }, ['file', 'type']),
  CompanyForm: object({
    username: str(), first_name: str(), last_name: str(), phone: str(), email: str(), password: str(),
    company_name: str(), description: str(), location: str(), company_logo: file,
  }),
  EventForm: object({ title: str(), description: str(), location: str(), event_poster: file }),
  AnnouncementForm: object({ title: str(), description: str(), image: file }),
  ApplyRequest: object({
    job_id: str({ format: 'uuid' }),
    user_answers: { type: 'array', items: object({ job_question_id: str({ format: 'uuid' }), answer: str() }) },
    documents: { type: 'array', items: object({ document_id: str({ format: 'uuid' }) }) },
  }, ['job_id', 'documents']),
  ApplyStatusRequest: object({ status: str({ enum: ['reviewed', 'approved', 'rejected'] }) }, ['status']),
  WishlistRequest: object({ job_id: str({ format: 'uuid' }) }, ['job_id']),
};

const errorResponse = (description) => ({
  description,
  content: { 'application/json': { schema: ref('ErrorResponse') } },
});

const buildPaths = () =>
  ENDPOINTS.reduce((paths, { path, method, ...options }) => {
    const { operation } = endpoint({ method, path, ...options });
    paths[path] = { ...paths[path], [method]: operation };
    return paths;
  }, {});

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Hubin Apps API',
    version: '1.1.0',
    description:
      'Backend Hubin Apps. Semua response memakai format { status, message, data, errors, meta? }. ' +
      'Autentikasi memakai header `Authorization: Bearer <accessToken>`.',
  },
  servers: [{ url: '/v1', description: 'API v1' }],
  tags: [...new Set(ENDPOINTS.map(({ tag }) => tag))].map((name) => ({ name })),
  paths: buildPaths(),
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    parameters: {
      Page: { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
      Limit: { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
    },
    schemas,
    responses: {
      Unauthorized: errorResponse('Token tidak ada, tidak valid, kedaluwarsa, atau akun sudah dihapus'),
      Forbidden: errorResponse('Role tidak memiliki akses'),
      NotFound: errorResponse('Data tidak ditemukan'),
      Conflict: errorResponse('Konflik data (duplikat, status tidak valid, atau masih direferensikan)'),
      ValidationError: errorResponse('Validasi gagal'),
      TooManyRequests: errorResponse('Terlalu banyak request (rate limit)'),
      InternalError: errorResponse('Kesalahan server (pesan generik, detail hanya ada di log server)'),
    },
  },
};
