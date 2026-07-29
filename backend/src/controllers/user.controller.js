const mongoose = require('mongoose');
const User = require('../models/User');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../config/roles');
const { getVisibleUsers } = require('../services/scope.service');


const listUsers = asyncHandler(async (req, res) => {
  const users = await getVisibleUsers(req.user);
  res.json({ success: true, count: users.length, data: users });
});


const listAssignableUsers = asyncHandler(async (req, res) => {
  let users;

  if (req.user.role === ROLES.MANAGER) {
    users = await User.find({ isActive: true }).select('username email role manager').sort({ username: 1 });
  } else if (req.user.role === ROLES.TEAM_LEAD) {
    users = await User.find({
      isActive: true,
      role: { $ne: ROLES.MANAGER }
      // $or: [{ manager: req.user._id }, { _id: req.user._id }]
    })
      .select('username email role manager')
      .sort({ username: 1 });
  } else {
    users = await User.find({ _id: req.user._id }).select('username email role manager');
  }

  res.json({ success: true, count: users.length, data: users });
});


const listTeamLeadsWithTasks = asyncHandler(async (req, res) => {
  const leads = await User.find({ role: ROLES.TEAM_LEAD, isActive: true }).sort({ username: 1 });

  const data = await Promise.all(
    leads.map(async (lead) => {
      const team = await User.find({ manager: lead._id, isActive: true }).select(
        'username email role'
      );
      const memberIds = [lead._id, ...team.map((m) => m._id)];

      const tasks = await Task.find({ assignedTo: { $in: memberIds } })
        .populate('assignedTo', 'username email role')
        .populate('createdBy', 'username email role')
        .sort({ updatedAt: -1 });

      return {
        teamLead: lead.toJSON(),
        teamSize: team.length,
        members: team,
        tasks,
        stats: {
          total: tasks.length,
          pending: tasks.filter((t) => t.status === 'pending').length,
          inProgress: tasks.filter((t) => t.status === 'in-progress').length,
          completed: tasks.filter((t) => t.status === 'completed').length
        }
      };
    })
  );

  res.json({ success: true, count: data.length, data });
});


const getUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid user id');

  const visible = await getVisibleUsers(req.user, {});
  const inScope =
    String(req.params.id) === String(req.user._id) ||
    visible.some((u) => String(u._id) === String(req.params.id));

  if (!inScope) throw ApiError.forbidden('You are not allowed to view this user');

  const user = await User.findById(req.params.id).populate('manager', 'username email role');
  if (!user) throw ApiError.notFound('User not found');

  res.json({ success: true, data: user });
});


const updateUserRole = asyncHandler(async (req, res) => {
  const { role, manager } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  if (String(user._id) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot change your own role');
  }

  if (role) {
    if (!Object.values(ROLES).includes(role)) throw ApiError.badRequest('Invalid role');
    user.role = role;
  }

  if (manager !== undefined) {
    if (manager === null || manager === '') {
      user.manager = null;
    } else {
      const managerDoc = await User.findById(manager);
      if (!managerDoc) throw ApiError.badRequest('The selected manager does not exist');
      if (String(managerDoc._id) === String(user._id)) {
        throw ApiError.badRequest('A user cannot report to themselves');
      }
      user.manager = managerDoc._id;
    }
  }

  await user.save();
  res.json({ success: true, message: 'User updated', data: user });
});


const getStats = asyncHandler(async (req, res) => {
  let userFilter;

  if (req.user.role === ROLES.MANAGER) {
    userFilter = null; // all tasks
  } else if (req.user.role === ROLES.TEAM_LEAD) {
    const team = await User.find({ manager: req.user._id }).select('_id');
    userFilter = [req.user._id, ...team.map((u) => u._id)];
  } else {
    userFilter = [req.user._id];
  }

  const match = userFilter ? { assignedTo: { $in: userFilter } } : {};

  const [total, pending, inProgress, completed] = await Promise.all([
    Task.countDocuments(match),
    Task.countDocuments({ ...match, status: 'pending' }),
    Task.countDocuments({ ...match, status: 'in-progress' }),
    Task.countDocuments({ ...match, status: 'completed' })
  ]);

  res.json({
    success: true,
    data: { total, pending, inProgress, completed }
  });
});

module.exports = {
  listUsers,
  listAssignableUsers,
  listTeamLeadsWithTasks,
  getUser,
  updateUserRole,
  getStats
};
