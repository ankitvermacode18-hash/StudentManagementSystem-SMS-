import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import ApiError from '../utils/ApiError.js';

export const getStudentProfile = async (userId) => {
  const student = await Student.findOne({ user: userId })
    .populate('user', 'name email role isActive lastLoginAt createdAt')
    .populate({
      path: 'classTeacher',
      populate: { path: 'user', select: 'name email' },
    });

  if (!student) throw ApiError.notFound('Student profile not found');
  return student;
};

export const getTeacherProfile = async (userId) => {
  const teacher = await Teacher.findOne({ user: userId }).populate(
    'user',
    'name email role isActive lastLoginAt createdAt'
  );
  if (!teacher) throw ApiError.notFound('Teacher profile not found');
  return teacher;
};
