import { body } from 'express-validator';
import { PAYMENT_METHODS } from '../utils/constants.js';

export const createFeeRules = [
  body('studentId').isMongoId().withMessage('Valid student is required'),
  body('semester').isInt({ min: 1, max: 8 }).withMessage('Invalid semester').toInt(),
  body('academicYear')
    .trim()
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('Academic year must be in the format YYYY-YYYY'),
  body('totalAmount').isFloat({ min: 1 }).withMessage('Total amount must be greater than 0').toFloat(),
  body('dueDate').isISO8601().withMessage('Valid due date is required').toDate(),
];

export const updateFeeRules = [
  body('totalAmount').optional().isFloat({ min: 1 }).withMessage('Invalid total amount').toFloat(),
  body('dueDate').optional().isISO8601().withMessage('Invalid due date').toDate(),
];

export const recordPaymentRules = [
  body('amount').isFloat({ min: 1 }).withMessage('Amount must be greater than 0').toFloat(),
  body('method').isIn(PAYMENT_METHODS).withMessage('Invalid payment method'),
  body('transactionId').optional({ values: 'falsy' }).trim().isLength({ max: 50 }),
  body('paidOn').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid payment date').toDate(),
];
