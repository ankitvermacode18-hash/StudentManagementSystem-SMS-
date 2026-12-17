import { Router } from 'express';
import { register, login, logout, getMe } from '../controllers/authController.js';
import { registerStudentRules, loginRules } from '../validators/authValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/register', authLimiter, registerStudentRules, validate, register);
router.post('/login', authLimiter, loginRules, validate, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);

export default router;
