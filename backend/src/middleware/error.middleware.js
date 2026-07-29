const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};


const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || [];

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `That ${field} is already in use`;
    errors = [{ field, message }];
  }

  const isExpectedDbFailure = /buffering timed out|ECONNREFUSED|ENOTFOUND|MongoNetworkError|MongoServerSelectionError|Topology|connection.*closed|buffering/i.test(err.message || '') || (err.name === 'MongooseError' && /buffering timed out|buffering/i.test(err.message || ''));

  if (isExpectedDbFailure) {
    statusCode = 503;
    message = 'Database is currently unavailable. Please try again later.';
  }

  if (statusCode >= 500 && !isExpectedDbFailure) {
    console.error('[error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors.length ? { errors } : {}),
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {})
  });
};

module.exports = { notFound, errorHandler };
