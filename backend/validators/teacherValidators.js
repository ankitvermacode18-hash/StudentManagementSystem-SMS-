import { body } from 'express-validator';
import { DEPARTMENTS, DESIGNATIONS } from '../utils/constants.js';

export const updateMyTeacherProfileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }),
  body('phone')
    .optional({ values: 'falsy' })
    .matches(/^[0-9+\-\s()]{7,15}$/)
    .withMessage('Invalid phone number'),
  body('qualification').optional().trim().isLength({ max: 120 }),
  body('officeRoom').optional().trim().isLength({ max: 30 }),
  body('designation').optional().isIn(DESIGNATIONS).withMessage('Invalid designation'),
  body('department').optional().isIn(DEPARTMENTS).withMessage('Invalid department'),
];
