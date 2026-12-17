import { body } from 'express-validator';

export const submitAssignmentRules = [
  body('assignmentId').isMongoId().withMessage('Valid assignment is required'),
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Submission content is required')
    .isLength({ max: 5000 }),
  body('fileUrl').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
];

export const gradeSubmissionRules = [
  body('marksAwarded').isFloat({ min: 0 }).withMessage('Marks must be a non-negative number').toFloat(),
  body('feedback').optional().trim().isLength({ max: 1000 }),
];
