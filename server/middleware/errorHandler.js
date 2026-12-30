const ApiError = require('./ApiError');

const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// Central error handler: converts every error into { success:false, message, errors? } without leaking internals.
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors;

  if (err.name === 'ValidationError') {
    status = 400;
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = 'Validation failed';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for "${err.path}"`;
    errors = [{ field: err.path, message }];
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON in request body';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Duplicate record';
  } else if (['MongoServerSelectionError', 'MongoNetworkError'].includes(err.name)) {
    status = 503;
    message = 'Database unavailable. Please try again shortly.';
  }

  if (status >= 500 && status !== 503) {
    console.error(err); // full detail only in server logs
    message = 'Internal server error';
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  res.status(status).json(body);
};

module.exports = { notFound, errorHandler };
