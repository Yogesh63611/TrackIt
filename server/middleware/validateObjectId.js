const mongoose = require('mongoose');
const ApiError = require('./ApiError');

module.exports = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(400, `Invalid application ID: "${req.params.id}"`);
  }
  next();
};
