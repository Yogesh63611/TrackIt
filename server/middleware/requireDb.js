const mongoose = require('mongoose');
const ApiError = require('./ApiError');

// Fail fast with 503 if the database connection is down, instead of hanging on buffered queries.
module.exports = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Database unavailable. Please try again shortly.');
  }
  next();
};
