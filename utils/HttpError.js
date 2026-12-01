// Error aplikasi dengan status HTTP. Pesan error < 500 aman ditampilkan ke client.
class HttpError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.errors = errors;
  }
}

HttpError.badRequest = (message = 'Bad request', errors) =>
  new HttpError(400, message, errors);
HttpError.unauthorized = (message = 'Access denied') =>
  new HttpError(401, message);
HttpError.forbidden = (message = "You don't have access!") =>
  new HttpError(403, message);
HttpError.notFound = (message = 'Data not found') =>
  new HttpError(404, message);
HttpError.conflict = (message = 'Data conflict') => new HttpError(409, message);

module.exports = HttpError;
