import { Router } from 'express';
import {
  listAssignments,
  getAssignment,
  createAssignment,
  updateAssignment,
  deleteAssignment,
} from '../controllers/assignmentController.js';
import {
  createAssignmentRules,
  updateAssignmentRules,
} from '../validators/assignmentValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(listAssignments)
  .post(authorize('teacher'), createAssignmentRules, validate, createAssignment);

router
  .route('/:id')
  .get(getAssignment)
  .put(authorize('teacher'), updateAssignmentRules, validate, updateAssignment)
  .delete(authorize('teacher'), deleteAssignment);

export default router;
