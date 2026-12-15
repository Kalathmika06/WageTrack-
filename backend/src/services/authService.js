const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('./AppError');
const sign = (u) => jwt.sign({ id: u._id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '12h' });
exports.login = async ({ email, password }) => {
  const u = await User.findOne({ email: (email || '').toLowerCase() });
  if (!u || !(await bcrypt.compare(password || '', u.password))) throw new AppError(401, 'Incorrect email or password');
  return { token: sign(u), user: { id: u._id, name: u.name, role: u.role } };
};
exports.register = async ({ name, email, password, role }) => {
  if (!password || password.length < 6) throw new AppError(400, 'Password must be at least 6 characters');
  const u = await User.create({ name, email, role, password: await bcrypt.hash(password, 10) });
  return { id: u._id, name: u.name, role: u.role };
};
