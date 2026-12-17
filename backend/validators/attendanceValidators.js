import { body } from 'express-validator';
import { ATTENDANCE_STATUS } from '../utils/constants.js';

export const markAttendanceRules = [
  body('subjectId').isMongoId().withMessage('Valid subject is required'),
  body('date').isISO8601().withMessage('Valid date is required').toDate(),
  body('records').isArray({ min: 1 }).withMessage('At least one attendance record is required'),
  body('records.*.studentId').isMongoId().withMessage('Invalid student in records'),
  body('records.*.status')
    .isIn(ATTENDANCE_STATUS)
    .withMessage('Status must be present or absent'),
  body('records.*.remarks').optional({ values: 'falsy' }).trim().isLength({ max: 150 }),
];

export const updateAttendanceRules = [
  body('status').isIn(ATTENDANCE_STATUS).withMessage('Status must be present or absent'),
  body('remarks').optional({ values: 'falsy' }).trim().isLength({ max: 150 }),
];
