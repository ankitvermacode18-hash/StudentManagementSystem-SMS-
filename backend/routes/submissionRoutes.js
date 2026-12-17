import { Router } from 'express';
import {
  submitAssignment,
  listSubmissionsByAssignment,
  gradeSubmission,
  getMySubmissions,
} from '../controllers/submissionController.js';
import {
  submitAssignmentRules,
  gradeSubmissionRules,
} from '../validators/submissionValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router.get('/me', authorize('student'), getMySubmissions);
router.post('/', authorize('student'), submitAssignmentRules, validate, submitAssignment);
router.get('/assignment/:assignmentId', authorize('teacher'), listSubmissionsByAssignment);
router.put('/:id/grade', authorize('teacher'), gradeSubmissionRules, validate, gradeSubmission);

export default router;
