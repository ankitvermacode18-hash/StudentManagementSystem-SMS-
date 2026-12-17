import { body } from 'express-validator';
import { DEPARTMENTS, SECTIONS } from '../utils/constants.js';

export const registerStudentRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 80 }),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain a number'),
  body('enrollmentNo')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9-]{4,20}$/)
    .withMessage('Enrollment number must be 4-20 alphanumeric characters'),
  body('department')
    .isIn(DEPARTMENTS)
    .withMessage(`Department must be one of: ${DEPARTMENTS.join(', ')}`),
  body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8').toInt(),
  body('batch')
    .trim()
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('Batch must be in the format YYYY-YYYY'),
  body('section').optional().isIn(SECTIONS).withMessage('Invalid section'),
  body('phone')
    .optional({ values: 'falsy' })
    .matches(/^[0-9+\-\s()]{7,15}$/)
    .withMessage('Invalid phone number'),
];

export const loginRules = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];
