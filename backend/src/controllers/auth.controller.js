const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateToken } = require('../utils/token');
const { ROLES } = require('../config/roles');

const register = asyncHandler(async (req, res) => {
  const { username, email, password, role, manager } = req.body;

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    const field = existing.email === email ? 'email' : 'username';
    throw ApiError.conflict(`That ${field} is already registered`);
  }

  const requestedRole = role && Object.values(ROLES).includes(role) ? role : ROLES.EMPLOYEE;

  let managerId = null;
  if (manager) {
    const managerDoc = await User.findById(manager);
    if (!managerDoc) throw ApiError.badRequest('The selected manager does not exist');

    if (requestedRole === ROLES.EMPLOYEE && managerDoc.role !== ROLES.TEAM_LEAD) {
      throw ApiError.badRequest('An employee must report to a team lead');
    }
    if (requestedRole === ROLES.TEAM_LEAD && managerDoc.role !== ROLES.MANAGER) {
      throw ApiError.badRequest('A team lead must report to a manager');
    }
    if (requestedRole === ROLES.MANAGER) {
      throw ApiError.badRequest('A manager cannot report to anyone');
    }
    managerId = managerDoc._id;
  }

  const user = await User.create({
    username,
    email,
    password,
    role: requestedRole,
    manager: managerId
  });

  const token = generateToken(user);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: { token, user: user.toJSON() }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const matches = await user.comparePassword(password);
  if (!matches) throw ApiError.unauthorized('Invalid email or password');

  if (!user.isActive) throw ApiError.forbidden('Your account has been deactivated');

  const token = generateToken(user);

  res.json({
    success: true,
    message: 'Login successful',
    data: { token, user: user.toJSON() }
  });
});


const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('manager', 'username email role');
  res.json({ success: true, data: user });
});


const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  const matches = await user.comparePassword(currentPassword);
  if (!matches) throw ApiError.badRequest('Current password is incorrect');

  user.password = newPassword;
  await user.save();

  res.json({ success: true, message: 'Password updated successfully' });
});

module.exports = { register, login, getMe, changePassword };
