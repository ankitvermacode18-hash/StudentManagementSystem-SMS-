import asyncHandler from '../utils/asyncHandler.js';
import { sendTokenCookie, clearTokenCookie } from '../utils/token.js';
import { authenticate, registerStudent } from '../services/authService.js';
import { getStudentProfile, getTeacherProfile } from '../services/profileService.js';

const getProfileForUser = (user) =>
  user.role === 'student' ? getStudentProfile(user._id) : getTeacherProfile(user._id);

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, enrollmentNo, department, semester, section, batch, phone } =
    req.body;

  const { user, profile } = await registerStudent({
    name,
    email,
    password,
    enrollmentNo,
    department,
    semester,
    section,
    batch,
    phone,
  });

  sendTokenCookie(res, user);

  res.status(201).json({
    success: true,
    message: 'Registration successful. Welcome to CampusFlow.',
    data: { user: user.toJSON(), profile },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await authenticate(email, password);
  sendTokenCookie(res, user);
  const profile = await getProfileForUser(user);

  res.json({
    success: true,
    message: `Welcome back, ${user.name.split(' ')[0]}!`,
    data: { user: user.toJSON(), profile },
  });
});

export const logout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

export const getMe = asyncHandler(async (req, res) => {
  const profile = await getProfileForUser(req.user);
  res.json({
    success: true,
    data: { user: req.user.toJSON(), profile },
  });
});
