import User from '../models/User.js';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import Result from '../models/Result.js';
import Submission from '../models/Submission.js';
import Fee from '../models/Fee.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildMeta, escapeRegex, getPagination } from '../utils/helpers.js';
import { getStudentProfile, getTeacherProfile } from '../services/profileService.js';
import { getStudentDashboard } from '../services/dashboardService.js';

const STUDENT_POPULATE = [
  { path: 'user', select: 'name email isActive lastLoginAt createdAt' },
  { path: 'classTeacher', populate: { path: 'user', select: 'name email' } },
];

export const listStudents = asyncHandler(async (req, res) => {
  const { search, department, semester, section, batch } = req.query;
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = {};

  if (department) filter.department = department;
  if (semester) filter.semester = Number(semester);
  if (section) filter.section = section;
  if (batch) filter.batch = batch;

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    const userIds = await User.find({
      role: 'student',
      $or: [{ name: regex }, { email: regex }],
    }).distinct('_id');
    filter.$or = [{ user: { $in: userIds } }, { enrollmentNo: regex }];
  }

  const [students, total] = await Promise.all([
    Student.find(filter)
      .populate('user', 'name email isActive')
      .populate({ path: 'classTeacher', populate: { path: 'user', select: 'name' } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Student.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: students,
    meta: buildMeta({ page, limit, total }),
  });
});

export const getStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id).populate(STUDENT_POPULATE);
  if (!student) throw ApiError.notFound('Student not found');

  if (req.user.role === 'student') {
    if (String(student.user._id) !== String(req.user._id)) {
      throw ApiError.forbidden('You can only view your own profile');
    }
  }

  res.json({ success: true, data: student });
});

export const createStudent = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    enrollmentNo,
    department,
    semester,
    section,
    batch,
    phone,
    dob,
    gender,
    address,
    guardianName,
    guardianPhone,
    classTeacher,
  } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) throw ApiError.conflict('An account with this email already exists');

  const existingEnrollment = await Student.findOne({ enrollmentNo: enrollmentNo.toUpperCase() });
  if (existingEnrollment) throw ApiError.conflict('This enrollment number is already in use');

  const creator = await getTeacherProfile(req.user._id);

  const user = await User.create({ name, email, password, role: 'student' });

  try {
    const student = await Student.create({
      user: user._id,
      enrollmentNo,
      department,
      semester,
      section,
      batch,
      phone,
      dob: dob || undefined,
      gender: gender || undefined,
      address,
      guardianName,
      guardianPhone,
      classTeacher: classTeacher || creator._id,
    });

    const populated = await Student.findById(student._id).populate(STUDENT_POPULATE);
    res.status(201).json({
      success: true,
      message: 'Student added successfully',
      data: populated,
    });
  } catch (error) {
    await User.findByIdAndDelete(user._id);
    throw error;
  }
});

export const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw ApiError.notFound('Student not found');

  const {
    name,
    email,
    department,
    semester,
    section,
    batch,
    phone,
    dob,
    gender,
    address,
    guardianName,
    guardianPhone,
    classTeacher,
  } = req.body;

  const user = await User.findById(student.user);
  if (!user) throw ApiError.notFound('Linked user account not found');

  if (email && email !== user.email) {
    const emailTaken = await User.findOne({ email, _id: { $ne: user._id } });
    if (emailTaken) throw ApiError.conflict('Email is already in use by another account');
    user.email = email;
  }
  if (name) user.name = name;
  await user.save();

  if (department !== undefined) student.department = department;
  if (semester !== undefined) student.semester = semester;
  if (section !== undefined) student.section = section;
  if (batch !== undefined) student.batch = batch;
  if (phone !== undefined) student.phone = phone;
  if (dob !== undefined) student.dob = dob || undefined;
  if (gender !== undefined) student.gender = gender || undefined;
  if (address !== undefined) student.address = address;
  if (guardianName !== undefined) student.guardianName = guardianName;
  if (guardianPhone !== undefined) student.guardianPhone = guardianPhone;
  if (classTeacher !== undefined) student.classTeacher = classTeacher || undefined;

  await student.save();

  const populated = await Student.findById(student._id).populate(STUDENT_POPULATE);
  res.json({
    success: true,
    message: 'Student updated successfully',
    data: populated,
  });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);
  const { name, phone, address, guardianName, guardianPhone, dob, gender } = req.body;

  if (name !== undefined) {
    await User.updateOne({ _id: req.user._id }, { name });
  }
  if (phone !== undefined) student.phone = phone;
  if (address !== undefined) student.address = address;
  if (guardianName !== undefined) student.guardianName = guardianName;
  if (guardianPhone !== undefined) student.guardianPhone = guardianPhone;
  if (dob !== undefined) student.dob = dob || undefined;
  if (gender !== undefined) student.gender = gender || undefined;

  await student.save();

  const updated = await getStudentProfile(req.user._id);
  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: updated,
  });
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw ApiError.notFound('Student not found');

  await Promise.all([
    Attendance.deleteMany({ student: student._id }),
    Result.deleteMany({ student: student._id }),
    Submission.deleteMany({ student: student._id }),
    Fee.deleteMany({ student: student._id }),
  ]);

  await Student.findByIdAndDelete(student._id);
  await User.findByIdAndDelete(student.user);

  res.json({ success: true, message: 'Student and all related records deleted' });
});

export const getMyDashboard = asyncHandler(async (req, res) => {
  const dashboard = await getStudentDashboard(req.user._id);
  res.json({ success: true, data: dashboard });
});
