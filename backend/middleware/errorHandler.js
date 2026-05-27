function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      error: 'Maximum file size is 50MB',
      code: 'FILE_TOO_LARGE',
    });
  }

  const status = err.status || 500;
  const message = err.message || 'Internal server error';

  res.status(status).json({
    error: message,
    code: err.code || 'INTERNAL_ERROR',
  });
}

module.exports = { errorHandler };
