const express = require('express');
const {
  listUsers,
  listAssignableUsers,
  listTeamLeadsWithTasks,
  getUser,
  updateUserRole,
  getStats
} = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { ROLES } = require('../config/roles');

const router = express.Router();

router.use(protect);

router.get('/', listUsers);
router.get('/assignable', listAssignableUsers);
router.get('/stats/overview', getStats);
router.get('/team-leads', authorize(ROLES.MANAGER), listTeamLeadsWithTasks);
router.get('/:id', getUser);
router.put('/:id/role', authorize(ROLES.MANAGER), updateUserRole);

module.exports = router;
