import { body } from 'express-validator';

export const createSemesterRules = [
  body('number').isInt({ min: 1, max: 8 }).withMessage('Semester number must be 1-8').toInt(),
  body('academicYear')
    .trim()
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('Academic year must be in the format YYYY-YYYY'),
  body('startDate').optional({ values: 'falsy' }).isISO8601().toDate(),
  body('endDate').optional({ values: 'falsy' }).isISO8601().toDate(),
  body('isActive').optional().isBoolean().toBoolean(),
];

export const updateSemesterRules = [
  body('academicYear')
    .optional()
    .trim()
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('Academic year must be in the format YYYY-YYYY'),
  body('startDate').optional({ values: 'falsy' }).isISO8601().toDate(),
  body('endDate').optional({ values: 'falsy' }).isISO8601().toDate(),
  body('isActive').optional().isBoolean().toBoolean(),
];
