const jwt = require('jsonwebtoken');
const AppError = require('../services/AppError');
exports.authenticate = (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { next(new AppError(401, 'Please log in to continue')); }
};
exports.authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new AppError(403, `Only ${roles.join(' / ')} can do this`));
