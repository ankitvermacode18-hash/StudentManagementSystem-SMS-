import { Router } from 'express';
import {
  listTeachers,
  getTeacher,
  updateMyProfile,
  getMyDashboard,
  getMyStudents,
} from '../controllers/teacherController.js';
import { updateMyTeacherProfileRules } from '../validators/teacherValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);
router.use(authorize('teacher'));

router.get('/', listTeachers);
router.get('/me/dashboard', getMyDashboard);
router.get('/me/students', getMyStudents);
router.put('/me', updateMyTeacherProfileRules, validate, updateMyProfile);
router.get('/:id', getTeacher);

export default router;
