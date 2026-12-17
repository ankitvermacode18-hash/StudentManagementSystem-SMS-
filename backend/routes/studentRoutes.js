import { Router } from 'express';
import {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  updateMyProfile,
  deleteStudent,
  getMyDashboard,
} from '../controllers/studentController.js';
import {
  createStudentRules,
  updateStudentRules,
  updateMyProfileRules,
} from '../validators/studentValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router.get('/me/dashboard', authorize('student'), getMyDashboard);
router.put('/me', authorize('student'), updateMyProfileRules, validate, updateMyProfile);

router.get('/', authorize('teacher'), listStudents);
router.post('/', authorize('teacher'), createStudentRules, validate, createStudent);
router.get('/:id', getStudent);
router.put('/:id', authorize('teacher'), updateStudentRules, validate, updateStudent);
router.delete('/:id', authorize('teacher'), deleteStudent);

export default router;
