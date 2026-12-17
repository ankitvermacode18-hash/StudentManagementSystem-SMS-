import { body } from 'express-validator';
import { DEPARTMENTS, SECTIONS } from '../utils/constants.js';

export const createStudentRules = [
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
  body('department').isIn(DEPARTMENTS).withMessage('Invalid department'),
  body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8').toInt(),
  body('section').optional().isIn(SECTIONS).withMessage('Invalid section'),
  body('batch')
    .trim()
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('Batch must be in the format YYYY-YYYY'),
  body('phone')
    .optional({ values: 'falsy' })
    .matches(/^[0-9+\-\s()]{7,15}$/)
    .withMessage('Invalid phone number'),
  body('dob').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid date of birth'),
  body('gender').optional({ values: 'falsy' }).isIn(['male', 'female', 'other']),
  body('guardianPhone')
    .optional({ values: 'falsy' })
    .matches(/^[0-9+\-\s()]{7,15}$/)
    .withMessage('Invalid guardian phone number'),
];

export const updateStudentRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }),
  body('email').optional().trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('department').optional().isIn(DEPARTMENTS).withMessage('Invalid department'),
  body('semester').optional().isInt({ min: 1, max: 8 }).withMessage('Invalid semester').toInt(),
  body('section').optional().isIn(SECTIONS).withMessage('Invalid section'),
  body('batch')
    .optional()
    .trim()
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('Batch must be in the format YYYY-YYYY'),
  body('phone')
    .optional({ values: 'falsy' })
    .matches(/^[0-9+\-\s()]{7,15}$/)
    .withMessage('Invalid phone number'),
  body('dob').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid date of birth'),
  body('gender').optional({ values: 'falsy' }).isIn(['male', 'female', 'other']),
  body('guardianPhone')
    .optional({ values: 'falsy' })
    .matches(/^[0-9+\-\s()]{7,15}$/)
    .withMessage('Invalid guardian phone number'),
  body('address').optional().trim().isLength({ max: 250 }),
  body('classTeacher').optional({ values: 'null' }).isMongoId().withMessage('Invalid class teacher'),
];

export const updateMyProfileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .matches(/^[0-9+\-\s()]{7,15}$/)
    .withMessage('Invalid phone number'),
  body('address').optional().trim().isLength({ max: 250 }),
  body('guardianName').optional().trim().isLength({ max: 80 }),
  body('guardianPhone')
    .optional({ values: 'falsy' })
    .matches(/^[0-9+\-\s()]{7,15}$/)
    .withMessage('Invalid guardian phone number'),
  body('dob').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid date of birth'),
  body('gender').optional({ values: 'falsy' }).isIn(['male', 'female', 'other']),
];
