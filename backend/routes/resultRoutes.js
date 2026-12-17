import { Router } from 'express';
import {
  uploadResults,
  updateResult,
  deleteResult,
  getMyResults,
  getStudentResults,
  getSubjectResults,
} from '../controllers/resultController.js';
import { uploadResultsRules, updateResultRules } from '../validators/resultValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router.get('/me', authorize('student'), getMyResults);
router.get('/student/:studentId', authorize('teacher'), getStudentResults);
router.get('/subject', authorize('teacher'), getSubjectResults);
router.post('/upload', authorize('teacher'), uploadResultsRules, validate, uploadResults);
router.put('/:id', authorize('teacher'), updateResultRules, validate, updateResult);
router.delete('/:id', authorize('teacher'), deleteResult);

export default router;
