
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');
const { ROLES } = require('../config/roles');

const run = async () => {
  await connectDB();

  console.log('[seed] clearing collections...');
  await Promise.all([User.deleteMany({}), Task.deleteMany({})]);

  console.log('[seed] creating users...');

  const manager = await User.create({
    username: 'manager',
    email: 'manager@demo.com',
    password: 'Password1',
    role: ROLES.MANAGER
  });

  const lead1 = await User.create({
    username: 'lead.alice',
    email: 'alice@demo.com',
    password: 'Password1',
    role: ROLES.TEAM_LEAD,
    manager: manager._id
  });

  const lead2 = await User.create({
    username: 'lead.bob',
    email: 'bob@demo.com',
    password: 'Password1',
    role: ROLES.TEAM_LEAD,
    manager: manager._id
  });

  const emp1 = await User.create({
    username: 'emp.charlie',
    email: 'charlie@demo.com',
    password: 'Password1',
    role: ROLES.EMPLOYEE,
    manager: lead1._id
  });

  const emp2 = await User.create({
    username: 'emp.diana',
    email: 'diana@demo.com',
    password: 'Password1',
    role: ROLES.EMPLOYEE,
    manager: lead1._id
  });

  const emp3 = await User.create({
    username: 'emp.eve',
    email: 'eve@demo.com',
    password: 'Password1',
    role: ROLES.EMPLOYEE,
    manager: lead2._id
  });

  console.log('[seed] creating tasks...');

  await Task.insertMany([
    {
      title: 'Prepare quarterly roadmap',
      description: 'Consolidate team input into the Q3 roadmap deck.',
      status: 'in-progress',
      priority: 'high',
      createdBy: manager._id,
      assignedTo: lead1._id
    },
    {
      title: 'Review vendor contracts',
      description: 'Legal review of the three shortlisted vendors.',
      status: 'pending',
      priority: 'medium',
      createdBy: manager._id,
      assignedTo: lead2._id
    },
    {
      title: 'Refactor authentication module',
      description: 'Move token handling into a dedicated service.',
      status: 'pending',
      priority: 'high',
      createdBy: lead1._id,
      assignedTo: emp1._id
    },
    {
      title: 'Write unit tests for task service',
      description: 'Target at least 80% coverage.',
      status: 'completed',
      priority: 'medium',
      completedAt: new Date(),
      createdBy: lead1._id,
      assignedTo: emp2._id
    },
    {
      title: 'Fix responsive layout on dashboard',
      description: 'Cards overflow below 480px width.',
      status: 'pending',
      priority: 'low',
      createdBy: emp3._id,
      assignedTo: emp3._id
    },
    {
      title: 'Update onboarding documentation',
      description: 'Add the new environment variables section.',
      status: 'in-progress',
      priority: 'low',
      createdBy: emp1._id,
      assignedTo: emp1._id
    }
  ]);

  console.log(`
[seed] done. Demo accounts (password for all: Password1)

  Manager    manager@demo.com
  Team Lead  alice@demo.com     (team: charlie, diana)
  Team Lead  bob@demo.com       (team: eve)
  Employee   charlie@demo.com
  Employee   diana@demo.com
  Employee   eve@demo.com
`);

  await mongoose.connection.close();
  process.exit(0);
};

run().catch(async (err) => {
  console.error('[seed] failed:', err);
  await mongoose.connection.close();
  process.exit(1);
});
