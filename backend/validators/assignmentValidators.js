import { body } from 'express-validator';

export const createAssignmentRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 150 }),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 2000 }),
  body('subjectId').isMongoId().withMessage('Valid subject is required'),
  body('dueDate').isISO8601().withMessage('Valid due date is required').toDate(),
  body('maxMarks').optional().isFloat({ min: 1, max: 100 }).toFloat(),
  body('attachmentUrl').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
];

export const updateAssignmentRules = [
  body('title').optional().trim().isLength({ min: 2, max: 150 }),
  body('description').optional().trim().isLength({ min: 2, max: 2000 }),
  body('dueDate').optional().isISO8601().withMessage('Invalid due date').toDate(),
  body('maxMarks').optional().isFloat({ min: 1, max: 100 }).toFloat(),
  body('attachmentUrl').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
  body('isActive').optional().isBoolean().toBoolean(),
];
