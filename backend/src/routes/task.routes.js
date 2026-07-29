const express = require('express');
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  toggleStatus,
  reassignTask,
  deleteTask
} = require('../controllers/task.controller');
const {
  createTaskRules,
  updateTaskRules,
  idRule,
  listTaskRules,
  reassignRules
} = require('../validators/task.validator');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const { ROLES } = require('../config/roles');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(listTaskRules, validate, getTasks)
  .post(createTaskRules, validate, createTask);

router
  .route('/:id')
  .get(idRule, validate, getTaskById)
  .put(updateTaskRules, validate, updateTask)
  .delete(idRule, validate, deleteTask);

router.patch('/:id/status', idRule, validate, toggleStatus);

router.patch(
  '/:id/reassign',
  authorize(ROLES.MANAGER, ROLES.TEAM_LEAD),
  reassignRules,
  validate,
  reassignTask
);

module.exports = router;
