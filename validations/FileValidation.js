module.exports = (_, { req }) => {
    const file = req.file;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    const maxSize = 4 * 1024 * 1024;
    if (!file) throw new Error('File is required');
    if (!allowedTypes.includes(file.mimetype)) {
      throw new Error('File type must be jpeg, png, or webp');
    }
    if (file.size > maxSize) {
      throw new Error('File size must be at most 4 MB');
    }
    return true;
  };