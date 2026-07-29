const Task = require('../models/Task');
const { TASK_STATUS } = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../config/roles');
const { getVisibleUserIds, canAssignTo, canAccessTask } = require('../services/scope.service');
const { emitTaskEvent } = require('../socket');

const POPULATE = [
  { path: 'assignedTo', select: 'username email role manager' },
  { path: 'createdBy', select: 'username email role manager' }
];


const getTasks = asyncHandler(async (req, res) => {
  const { status, assignedTo, search, sort = '-updatedAt' } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);

  const visibleIds = await getVisibleUserIds(req.user);

  const filter = {
    $or: [{ assignedTo: { $in: visibleIds } }, { createdBy: { $in: visibleIds } }]
  };

  if (status && status !== 'all') filter.status = status;

  if (assignedTo) {
    const allowed = visibleIds.some((id) => String(id) === String(assignedTo));
    if (!allowed) throw ApiError.forbidden('You are not allowed to view that user’s tasks');
    filter.$or = [{ assignedTo }];
  }

  if (search) {
    filter.$and = [
      {
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ]
      }
    ];
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate(POPULATE)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Task.countDocuments(filter)
  ]);

  res.json({
    success: true,
    count: tasks.length,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    data: tasks
  });
});


const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(POPULATE);
  if (!task) throw ApiError.notFound('Task not found');

  const allowed = await canAccessTask(req.user, task);
  if (!allowed) throw ApiError.forbidden('You are not allowed to view this task');

  res.json({ success: true, data: task });
});


const createTask = asyncHandler(async (req, res) => {
  const { title, description, status, priority, dueDate } = req.body;

  let assignedTo = req.user._id;

  if (req.user.role === ROLES.EMPLOYEE) {
      assignedTo = req.user._id;
  } else if (req.body.assignedTo) {
    const allowed = await canAssignTo(req.user, req.body.assignedTo);
    if (!allowed) throw ApiError.forbidden('You are not allowed to assign a task to that user');
    assignedTo = req.body.assignedTo;
  }

  const task = await Task.create({
    title,
    description: description || '',
    status: status || TASK_STATUS.PENDING,
    priority: priority || 'medium',
    dueDate: dueDate || null,
    createdBy: req.user._id,
    assignedTo
  });

  const populated = await Task.findById(task._id).populate(POPULATE);
  emitTaskEvent('task:created', populated);

  res.status(201).json({ success: true, message: 'Task created', data: populated });
});


const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(POPULATE);
  if (!task) throw ApiError.notFound('Task not found');

  const allowed = await canAccessTask(req.user, task);
  if (!allowed) throw ApiError.forbidden('You are not allowed to modify this task');

  const { title, description, status, priority, dueDate, assignedTo } = req.body;

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (priority !== undefined) task.priority = priority;
  if (dueDate !== undefined) task.dueDate = dueDate || null;

  if (status !== undefined) {
    task.status = status;
    task.completedAt = status === TASK_STATUS.COMPLETED ? new Date() : null;
  }

  if (assignedTo !== undefined && String(assignedTo) !== String(task.assignedTo?._id)) {
    if (req.user.role === ROLES.EMPLOYEE) {
      throw ApiError.forbidden('Employees cannot reassign tasks');
    }
    const canAssign = await canAssignTo(req.user, assignedTo);
    if (!canAssign) throw ApiError.forbidden('You are not allowed to assign a task to that user');
    task.assignedTo = assignedTo;
  }

  await task.save();

  const populated = await Task.findById(task._id).populate(POPULATE);
  emitTaskEvent('task:updated', populated);

  res.json({ success: true, message: 'Task updated', data: populated });
});


const toggleStatus = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(POPULATE);
  if (!task) throw ApiError.notFound('Task not found');

  const allowed = await canAccessTask(req.user, task);
  if (!allowed) throw ApiError.forbidden('You are not allowed to modify this task');

  const nextStatus =
    req.body.status ||
    (task.status === TASK_STATUS.COMPLETED ? TASK_STATUS.PENDING : TASK_STATUS.COMPLETED);

  if (!Object.values(TASK_STATUS).includes(nextStatus)) {
    throw ApiError.badRequest(`Status must be one of: ${Object.values(TASK_STATUS).join(', ')}`);
  }

  task.status = nextStatus;
  task.completedAt = nextStatus === TASK_STATUS.COMPLETED ? new Date() : null;
  await task.save();

  const populated = await Task.findById(task._id).populate(POPULATE);
  emitTaskEvent('task:updated', populated);

  res.json({ success: true, message: `Task marked as ${nextStatus}`, data: populated });
});


const reassignTask = asyncHandler(async (req, res) => {
  const { assignedTo } = req.body;

  const task = await Task.findById(req.params.id).populate(POPULATE);
  if (!task) throw ApiError.notFound('Task not found');

  const allowed = await canAccessTask(req.user, task);
  if (!allowed) throw ApiError.forbidden('You are not allowed to modify this task');

  const canAssign = await canAssignTo(req.user, assignedTo);
  if (!canAssign) throw ApiError.forbidden('You are not allowed to assign a task to that user');

  task.assignedTo = assignedTo;
  await task.save();

  const populated = await Task.findById(task._id).populate(POPULATE);
  emitTaskEvent('task:updated', populated);

  res.json({ success: true, message: 'Task reassigned', data: populated });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(POPULATE);
  if (!task) throw ApiError.notFound('Task not found');

  const allowed = await canAccessTask(req.user, task);
  if (!allowed) throw ApiError.forbidden('You are not allowed to delete this task');

  const snapshot = task.toJSON();
  await task.deleteOne();

  emitTaskEvent('task:deleted', snapshot);

  res.json({ success: true, message: 'Task deleted', data: { id: snapshot.id || snapshot._id } });
});

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  toggleStatus,
  reassignTask,
  deleteTask
};
