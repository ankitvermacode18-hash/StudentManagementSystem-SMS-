import User from '../models/User.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import ApiError from '../utils/ApiError.js';
import { getStudentProfile } from './profileService.js';

export const registerStudent = async ({
  name,
  email,
  password,
  enrollmentNo,
  department,
  semester,
  section,
  batch,
  phone,
}) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const existingEnrollment = await Student.findOne({ enrollmentNo: enrollmentNo.toUpperCase() });
  if (existingEnrollment) {
    throw ApiError.conflict('This enrollment number is already registered');
  }

  const user = await User.create({ name, email, password, role: 'student' });

  try {
    const classSubject = await Subject.findOne({
      department,
      semester,
      teacher: { $ne: null },
    }).sort({ createdAt: 1 });

    await Student.create({
      user: user._id,
      enrollmentNo: enrollmentNo.toUpperCase(),
      department,
      semester,
      section: section || 'A',
      batch,
      phone,
      classTeacher: classSubject?.teacher || undefined,
    });
  } catch (error) {
    await User.findByIdAndDelete(user._id);
    throw error;
  }

  const profile = await getStudentProfile(user._id);
  return { user, profile };
};

export const authenticate = async (email, password) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!user.isActive) {
    throw ApiError.forbidden('Your account has been deactivated. Contact the administration.');
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  user.lastLoginAt = new Date();
  await User.updateOne({ _id: user._id }, { lastLoginAt: user.lastLoginAt });
  user.password = undefined;

  return user;
};
