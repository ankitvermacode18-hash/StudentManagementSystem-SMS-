import Subject from '../models/Subject.js';
import Teacher from '../models/Teacher.js';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import Result from '../models/Result.js';
import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildMeta, escapeRegex, getPagination } from '../utils/helpers.js';
import { getStudentProfile, getTeacherProfile } from '../services/profileService.js';

const TEACHER_POPULATE = {
  path: 'teacher',
  populate: { path: 'user', select: 'name email' },
};

export const listSubjects = asyncHandler(async (req, res) => {
  const { search, semester, department } = req.query;
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 50 });
  const filter = {};

  if (req.user.role === 'teacher') {
    const teacher = await getTeacherProfile(req.user._id);
    filter.teacher = teacher._id;
  } else {
    const student = await getStudentProfile(req.user._id);
    filter.department = student.department;
    filter.semester = student.semester;
  }

  if (department && req.user.role === 'teacher') filter.department = department;
  if (semester && req.user.role === 'teacher') filter.semester = Number(semester);
  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { code: regex }];
  }

  const [subjects, total] = await Promise.all([
    Subject.find(filter)
      .populate(TEACHER_POPULATE)
      .sort({ semester: 1, name: 1 })
      .skip(skip)
      .limit(limit),
    Subject.countDocuments(filter),
  ]);

  res.json({ success: true, data: subjects, meta: buildMeta({ page, limit, total }) });
});

export const getSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id).populate(TEACHER_POPULATE);
  if (!subject) throw ApiError.notFound('Subject not found');

  if (req.user.role === 'student') {
    const student = await getStudentProfile(req.user._id);
    if (subject.department !== student.department || subject.semester !== student.semester) {
      throw ApiError.forbidden('This subject is not part of your current semester');
    }
  }

  res.json({ success: true, data: subject });
});

export const createSubject = asyncHandler(async (req, res) => {
  const { name, code, department, semester, credits, teacher, description } = req.body;
  const creator = await getTeacherProfile(req.user._id);

  const existing = await Subject.findOne({ code: code.toUpperCase() });
  if (existing) throw ApiError.conflict(`A subject with code ${code.toUpperCase()} already exists`);

  let teacherId = creator._id;
  if (teacher) {
    const teacherDoc = await Teacher.findById(teacher);
    if (!teacherDoc) throw ApiError.badRequest('Assigned teacher not found');
    teacherId = teacherDoc._id;
  }

  const subject = await Subject.create({
    name,
    code,
    department,
    semester,
    credits,
    teacher: teacherId,
    description,
  });

  const populated = await Subject.findById(subject._id).populate(TEACHER_POPULATE);
  res.status(201).json({
    success: true,
    message: 'Subject created successfully',
    data: populated,
  });
});

export const updateSubject = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const subject = await Subject.findById(req.params.id);
  if (!subject) throw ApiError.notFound('Subject not found');

  if (String(subject.teacher) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only manage subjects assigned to you');
  }

  const { name, code, department, semester, credits, teacher: newTeacher, description } = req.body;

  if (code && code.toUpperCase() !== subject.code) {
    const duplicate = await Subject.findOne({ code: code.toUpperCase(), _id: { $ne: subject._id } });
    if (duplicate) throw ApiError.conflict(`A subject with code ${code.toUpperCase()} already exists`);
    subject.code = code;
  }

  if (newTeacher !== undefined) {
    if (newTeacher) {
      const teacherDoc = await Teacher.findById(newTeacher);
      if (!teacherDoc) throw ApiError.badRequest('Assigned teacher not found');
      subject.teacher = teacherDoc._id;
    } else {
      subject.teacher = teacher._id;
    }
  }

  if (name !== undefined) subject.name = name;
  if (department !== undefined) subject.department = department;
  if (semester !== undefined) subject.semester = semester;
  if (credits !== undefined) subject.credits = credits;
  if (description !== undefined) subject.description = description;

  await subject.save();

  const populated = await Subject.findById(subject._id).populate(TEACHER_POPULATE);
  res.json({
    success: true,
    message: 'Subject updated successfully',
    data: populated,
  });
});

export const deleteSubject = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const subject = await Subject.findById(req.params.id);
  if (!subject) throw ApiError.notFound('Subject not found');

  if (String(subject.teacher) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only delete subjects assigned to you');
  }

  const [attendanceCount, resultCount, assignmentCount] = await Promise.all([
    Attendance.countDocuments({ subject: subject._id }),
    Result.countDocuments({ subject: subject._id }),
    Assignment.countDocuments({ subject: subject._id }),
  ]);

  if (attendanceCount || resultCount || assignmentCount) {
    throw ApiError.conflict(
      'This subject has attendance, results or assignments linked to it and cannot be deleted. Update it instead.'
    );
  }

  await subject.deleteOne();
  res.json({ success: true, message: 'Subject deleted successfully' });
});
