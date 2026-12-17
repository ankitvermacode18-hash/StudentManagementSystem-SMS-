import { body } from 'express-validator';

export const uploadResultsRules = [
  body('subjectId').isMongoId().withMessage('Valid subject is required'),
  body('academicYear')
    .optional({ values: 'falsy' })
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('Academic year must be in the format YYYY-YYYY'),
  body('results').isArray({ min: 1 }).withMessage('At least one result is required'),
  body('results.*.studentId').isMongoId().withMessage('Invalid student in results'),
  body('results.*.marksObtained')
    .isFloat({ min: 0 })
    .withMessage('Marks must be a non-negative number')
    .toFloat(),
  body('results.*.maxMarks').optional().isFloat({ min: 1, max: 1000 }).toFloat(),
];

export const updateResultRules = [
  body('marksObtained').isFloat({ min: 0 }).withMessage('Marks must be a non-negative number').toFloat(),
  body('maxMarks').optional().isFloat({ min: 1, max: 1000 }).toFloat(),
];
