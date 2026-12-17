import { Router } from 'express';
import {
  listFees,
  getFeeStats,
  getMyFees,
  createFee,
  updateFee,
  recordPayment,
  deleteFee,
} from '../controllers/feeController.js';
import {
  createFeeRules,
  updateFeeRules,
  recordPaymentRules,
} from '../validators/feeValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router.get('/me', authorize('student'), getMyFees);
router.get('/stats', authorize('teacher'), getFeeStats);

router
  .route('/')
  .get(authorize('teacher'), listFees)
  .post(authorize('teacher'), createFeeRules, validate, createFee);

router
  .route('/:id')
  .put(authorize('teacher'), updateFeeRules, validate, updateFee)
  .delete(authorize('teacher'), deleteFee);

router.post('/:id/payments', authorize('teacher'), recordPaymentRules, validate, recordPayment);

export default router;
