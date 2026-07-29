const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const { ROLES } = require('./config/roles');

let io = null;

const initSocket = (httpServer) => {
  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:4200')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true }
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!token) return next(new Error('Authentication token missing'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id role manager isActive');

      if (!user || !user.isActive) return next(new Error('User no longer active'));

      socket.user = {
        id: user._id.toString(),
        role: user.role,
        manager: user.manager ? user.manager.toString() : null
      };
      return next();
    } catch (err) {
      return next(new Error('Socket authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role, manager } = socket.user;

    socket.join(`user:${id}`);

    if (role === ROLES.MANAGER) {
      socket.join('managers');
    } else if (role === ROLES.TEAM_LEAD) {
      socket.join(`lead:${id}`);
    } else if (manager) {
      socket.join(`lead:${manager}`);
    }

    console.log(`[socket] connected ${socket.id} (user ${id}, role ${role})`);

    socket.on('disconnect', () => {
      console.log(`[socket] disconnected ${socket.id}`);
    });
  });

  return io;
};


const roomsForTask = (task) => {
  const rooms = new Set(['managers']);

  const assignee = task.assignedTo?._id || task.assignedTo;
  const creator = task.createdBy?._id || task.createdBy;

  if (assignee) rooms.add(`user:${assignee.toString()}`);
  if (creator) rooms.add(`user:${creator.toString()}`);

  const assigneeLead = task.assignedTo?.manager;
  const creatorLead = task.createdBy?.manager;
  if (assigneeLead) rooms.add(`lead:${assigneeLead.toString()}`);
  if (creatorLead) rooms.add(`lead:${creatorLead.toString()}`);

  if (assignee) rooms.add(`lead:${assignee.toString()}`);
  if (creator) rooms.add(`lead:${creator.toString()}`);

  return [...rooms];
};

const emitTaskEvent = (event, task) => {
  if (!io || !task) return;
  const payload = typeof task.toJSON === 'function' ? task.toJSON() : task;
  io.to(roomsForTask(task)).emit(event, payload);
};

const getIO = () => io;

module.exports = { initSocket, emitTaskEvent, getIO };
