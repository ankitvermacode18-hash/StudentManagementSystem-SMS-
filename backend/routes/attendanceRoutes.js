import { Router } from 'express';
import {
  markAttendance,
  getClassAttendance,
  updateAttendance,
  listAttendance,
  getMyAttendance,
  getStudentAttendanceSummary,
  getSubjectAttendanceStats,
} from '../controllers/attendanceController.js';
import {
  markAttendanceRules,
  updateAttendanceRules,
} from '../validators/attendanceValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

router.get('/me', authorize('student'), getMyAttendance);
router.get('/summary/:studentId', getStudentAttendanceSummary);

router.get('/class', authorize('teacher'), getClassAttendance);
router.get('/subject-stats', authorize('teacher'), getSubjectAttendanceStats);
router.post('/mark', authorize('teacher'), markAttendanceRules, validate, markAttendance);

router.get('/', authorize('teacher'), listAttendance);
router.put('/:id', authorize('teacher'), updateAttendanceRules, validate, updateAttendance);

export default router;
