import { Router } from 'express';
import {
  listSubjects,
  getSubject,
  createSubject,
  updateSubject,
  deleteSubject,
} from '../controllers/subjectController.js';
import { createSubjectRules, updateSubjectRules } from '../validators/subjectValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(listSubjects)
  .post(authorize('teacher'), createSubjectRules, validate, createSubject);

router
  .route('/:id')
  .get(getSubject)
  .put(authorize('teacher'), updateSubjectRules, validate, updateSubject)
  .delete(authorize('teacher'), deleteSubject);

export default router;
