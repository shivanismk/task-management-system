const { body, param, query } = require('express-validator');
const { TASK_STATUS, TASK_PRIORITY } = require('../models/Task');

const STATUSES = Object.values(TASK_STATUS);
const PRIORITIES = Object.values(TASK_PRIORITY);

const createTaskRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 3, max: 120 })
    .withMessage('Title must be between 3 and 120 characters'),

  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),

  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}`),

  body('priority')
    .optional()
    .isIn(PRIORITIES)
    .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),

  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Due date must be a valid date'),

  body('assignedTo')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('assignedTo must be a valid user id')
];

const updateTaskRules = [
  param('id').isMongoId().withMessage('Invalid task id'),

  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Title must be between 3 and 120 characters'),

  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),

  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}`),

  body('priority')
    .optional()
    .isIn(PRIORITIES)
    .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),

  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Due date must be a valid date'),

  body('assignedTo')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('assignedTo must be a valid user id')
];

const idRule = [param('id').isMongoId().withMessage('Invalid task id')];

const listTaskRules = [
  query('status')
    .optional()
    .isIn([...STATUSES, 'all'])
    .withMessage(`Status filter must be one of: ${[...STATUSES, 'all'].join(', ')}`),
  query('assignedTo').optional().isMongoId().withMessage('assignedTo must be a valid user id'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

const reassignRules = [
  param('id').isMongoId().withMessage('Invalid task id'),
  body('assignedTo').isMongoId().withMessage('assignedTo must be a valid user id')
];

module.exports = {
  createTaskRules,
  updateTaskRules,
  idRule,
  listTaskRules,
  reassignRules
};
