import { Router } from 'express';
import {
  listSemesters,
  createSemester,
  updateSemester,
  deleteSemester,
} from '../controllers/semesterController.js';
import {
  createSemesterRules,
  updateSemesterRules,
} from '../validators/semesterValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(listSemesters)
  .post(authorize('teacher'), createSemesterRules, validate, createSemester);

router
  .route('/:id')
  .put(authorize('teacher'), updateSemesterRules, validate, updateSemester)
  .delete(authorize('teacher'), deleteSemester);

export default router;
