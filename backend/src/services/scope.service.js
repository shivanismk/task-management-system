const User = require('../models/User');
const { ROLES } = require('../config/roles');

const getVisibleUserIds = async (actor) => {
  if (actor.role === ROLES.MANAGER) {
    const users = await User.find({ isActive: true }).select('_id');
    return users.map((u) => u._id);
  }

  if (actor.role === ROLES.TEAM_LEAD) {
    const team = await User.find({ manager: actor._id, isActive: true }).select('_id');
    return [actor._id, ...team.map((u) => u._id)];
  }

  return [actor._id];
};

const getVisibleUsers = async (actor, extraFilter = {}) => {
  if (actor.role === ROLES.MANAGER) {
    return User.find({ _id: { $ne: actor._id }, ...extraFilter })
      .populate('manager', 'username email role')
      .sort({ role: 1, username: 1 });
  }

  if (actor.role === ROLES.TEAM_LEAD) {
    return User.find({
      $or: [{ manager: actor._id }, { _id: actor._id }],
      ...extraFilter
    })
      .populate('manager', 'username email role')
      .sort({ username: 1 });
  }

  return User.find({ _id: actor._id, ...extraFilter }).populate(
    'manager',
    'username email role'
  );
};

const canAssignTo = async (actor, targetUserId) => {
  const target = String(targetUserId);

  if (String(actor._id) === target) return true;

  if (actor.role === ROLES.MANAGER) {
    const exists = await User.exists({ _id: target, isActive: true });
    return Boolean(exists);
  }

  if (actor.role === ROLES.TEAM_LEAD) {
    const exists = await User.exists({ _id: target, isActive: true });
    return Boolean(exists);
  }

  return false;
};

const canAccessTask = async (actor, task) => {
  const assignee = String(task.assignedTo?._id || task.assignedTo);
  const creator = String(task.createdBy?._id || task.createdBy);
  const me = String(actor._id);

  if (actor.role === ROLES.MANAGER) return true;

  if (me === assignee || me === creator) return true;

  if (actor.role === ROLES.TEAM_LEAD) {
    const isMyReport = await User.exists({
      _id: { $in: [assignee, creator] },
      manager: actor._id
    });
    return Boolean(isMyReport);
  }

  return false;
};

module.exports = { getVisibleUserIds, getVisibleUsers, canAssignTo, canAccessTask };
