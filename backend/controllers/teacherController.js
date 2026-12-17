import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Subject from '../models/Subject.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildMeta, escapeRegex, getPagination } from '../utils/helpers.js';
import { getTeacherProfile } from '../services/profileService.js';
import { getTeacherDashboard } from '../services/dashboardService.js';
import { getAssignedStudents } from '../services/teacherService.js';

export const listTeachers = asyncHandler(async (req, res) => {
  const { search, department } = req.query;
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = {};

  if (department) filter.department = department;
  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    const userIds = await User.find({
      role: 'teacher',
      $or: [{ name: regex }, { email: regex }],
    }).distinct('_id');
    filter.$or = [{ user: { $in: userIds } }, { employeeId: regex }];
  }

  const [teachers, total] = await Promise.all([
    Teacher.find(filter)
      .populate('user', 'name email isActive')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Teacher.countDocuments(filter),
  ]);

  res.json({ success: true, data: teachers, meta: buildMeta({ page, limit, total }) });
});

export const getTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id).populate(
    'user',
    'name email isActive lastLoginAt'
  );
  if (!teacher) throw ApiError.notFound('Teacher not found');

  const subjects = await Subject.find({ teacher: teacher._id }).sort({ semester: 1, name: 1 });
  res.json({ success: true, data: { teacher, subjects } });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const { name, phone, qualification, officeRoom, designation, department } = req.body;

  if (name !== undefined) {
    await User.updateOne({ _id: req.user._id }, { name });
  }
  if (phone !== undefined) teacher.phone = phone;
  if (qualification !== undefined) teacher.qualification = qualification;
  if (officeRoom !== undefined) teacher.officeRoom = officeRoom;
  if (designation !== undefined) teacher.designation = designation;
  if (department !== undefined) teacher.department = department;

  await teacher.save();

  const updated = await getTeacherProfile(req.user._id);
  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: updated,
  });
});

export const getMyDashboard = asyncHandler(async (req, res) => {
  const dashboard = await getTeacherDashboard(req.user._id);
  res.json({ success: true, data: dashboard });
});

export const getMyStudents = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const { students, meta } = await getAssignedStudents(teacher._id, req.query);
  res.json({ success: true, data: students, meta });
});
