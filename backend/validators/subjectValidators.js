import { body } from 'express-validator';
import { DEPARTMENTS } from '../utils/constants.js';

export const createSubjectRules = [
  body('name').trim().notEmpty().withMessage('Subject name is required').isLength({ max: 120 }),
  body('code')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9-]{3,15}$/)
    .withMessage('Subject code must be 3-15 alphanumeric characters'),
  body('department').isIn(DEPARTMENTS).withMessage('Invalid department'),
  body('semester').isInt({ min: 1, max: 8 }).withMessage('Invalid semester').toInt(),
  body('credits').isInt({ min: 1, max: 6 }).withMessage('Credits must be between 1 and 6').toInt(),
  body('teacher').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid teacher'),
  body('description').optional().trim().isLength({ max: 300 }),
];

export const updateSubjectRules = [
  body('name').optional().trim().isLength({ min: 2, max: 120 }),
  body('code')
    .optional()
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9-]{3,15}$/)
    .withMessage('Subject code must be 3-15 alphanumeric characters'),
  body('department').optional().isIn(DEPARTMENTS).withMessage('Invalid department'),
  body('semester').optional().isInt({ min: 1, max: 8 }).withMessage('Invalid semester').toInt(),
  body('credits').optional().isInt({ min: 1, max: 6 }).withMessage('Invalid credits').toInt(),
  body('teacher').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid teacher'),
  body('description').optional().trim().isLength({ max: 300 }),
];
