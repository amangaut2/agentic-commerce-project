function errorHandler(err, req, res, next) {
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal Server Error',
    ...(err.suggestions && { suggestions: err.suggestions })
  });
}

module.exports = errorHandler;
