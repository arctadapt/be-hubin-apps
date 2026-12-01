const ExtendResponse = (req, res, next) => {
  const response = {
    status: 200,
    message: "",
    data: [],
    errors: []
  }

  // `extra` untuk field top-level tambahan demi kompatibilitas client lama (mis. login: { token })
  res.sendSuccess = (data, message = "Success", status = 200, meta, extra = {}) => {
    return res.status(status).json({ ...response, status, data, message, meta, ...extra });
  };

  next();
};

module.exports = ExtendResponse;
