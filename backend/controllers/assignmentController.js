import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import Subject from '../models/Subject.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildMeta, escapeRegex, getPagination } from '../utils/helpers.js';
import { getStudentProfile, getTeacherProfile } from '../services/profileService.js';

const getOwnedSubject = async (subjectId, teacherId) => {
  const subject = await Subject.findById(subjectId);
  if (!subject) throw ApiError.notFound('Subject not found');
  if (String(subject.teacher) !== String(teacherId)) {
    throw ApiError.forbidden('You can only create assignments for subjects assigned to you');
  }
  return subject;
};

export const listAssignments = asyncHandler(async (req, res) => {
  const { subjectId, status, search } = req.query;
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const now = new Date();
  const andConditions = [];

  if (subjectId) andConditions.push({ subject: subjectId });

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    andConditions.push({ $or: [{ title: regex }, { description: regex }] });
  }

  if (req.user.role === 'student') {
    const student = await getStudentProfile(req.user._id);
    andConditions.push({ department: student.department, semester: student.semester });

    if (status === 'active') {
      andConditions.push({ isActive: true, dueDate: { $gte: now } });
    } else if (status === 'overdue') {
      andConditions.push({ $or: [{ dueDate: { $lt: now } }, { isActive: false }] });
    }

    const filter = andConditions.length ? { $and: andConditions } : {};
    const [assignments, total] = await Promise.all([
      Assignment.find(filter)
        .populate('subject', 'name code')
        .populate({ path: 'teacher', populate: { path: 'user', select: 'name' } })
        .sort({ dueDate: -1 })
        .skip(skip)
        .limit(limit),
      Assignment.countDocuments(filter),
    ]);

    const submissions = await Submission.find({
      student: student._id,
      assignment: { $in: assignments.map((a) => a._id) },
    }).select('assignment status marksAwarded submittedAt feedback');

    const submissionMap = new Map(submissions.map((s) => [String(s.assignment), s]));

    const data = assignments.map((a) => {
      const sub = submissionMap.get(String(a._id));
      return {
        ...a.toObject(),
        mySubmission: sub
          ? {
              _id: sub._id,
              status: sub.status,
              marksAwarded: sub.marksAwarded,
              submittedAt: sub.submittedAt,
            }
          : null,
      };
    });

    return res.json({ success: true, data, meta: buildMeta({ page, limit, total }) });
  }

  const teacher = await getTeacherProfile(req.user._id);
  andConditions.push({ teacher: teacher._id });

  if (status === 'active') {
    andConditions.push({ isActive: true, dueDate: { $gte: now } });
  } else if (status === 'closed') {
    andConditions.push({ $or: [{ isActive: false }, { dueDate: { $lt: now } }] });
  }

  const filter = andConditions.length ? { $and: andConditions } : {};
  const [assignments, total] = await Promise.all([
    Assignment.find(filter)
      .populate('subject', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Assignment.countDocuments(filter),
  ]);

  const ids = assignments.map((a) => a._id);
  const counts = await Submission.aggregate([
    { $match: { assignment: { $in: ids } } },
    {
      $group: {
        _id: '$assignment',
        total: { $sum: 1 },
        graded: { $sum: { $cond: [{ $eq: ['$status', 'graded'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
      },
    },
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c]));

  const data = assignments.map((a) => {
    const c = countMap.get(String(a._id));
    return {
      ...a.toObject(),
      submissionCount: c?.total || 0,
      gradedCount: c?.graded || 0,
      lateCount: c?.late || 0,
    };
  });

  res.json({ success: true, data, meta: buildMeta({ page, limit, total }) });
});

export const getAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id)
    .populate('subject', 'name code credits')
    .populate({ path: 'teacher', populate: { path: 'user', select: 'name email' } });
  if (!assignment) throw ApiError.notFound('Assignment not found');

  if (req.user.role === 'student') {
    const student = await getStudentProfile(req.user._id);
    if (
      assignment.department !== student.department ||
      assignment.semester !== student.semester
    ) {
      throw ApiError.forbidden('This assignment is not available for your class');
    }
    const mySubmission = await Submission.findOne({
      assignment: assignment._id,
      student: student._id,
    });
    return res.json({
      success: true,
      data: { ...assignment.toObject(), mySubmission: mySubmission || null },
    });
  }

  const teacher = await getTeacherProfile(req.user._id);
  if (String(assignment.teacher._id) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only view assignments created by you');
  }

  const counts = await Submission.aggregate([
    { $match: { assignment: assignment._id } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        graded: { $sum: { $cond: [{ $eq: ['$status', 'graded'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
      },
    },
  ]);

  res.json({
    success: true,
    data: {
      ...assignment.toObject(),
      submissionCount: counts[0]?.total || 0,
      gradedCount: counts[0]?.graded || 0,
      lateCount: counts[0]?.late || 0,
    },
  });
});

export const createAssignment = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const { title, description, subjectId, dueDate, maxMarks, attachmentUrl } = req.body;

  const subject = await getOwnedSubject(subjectId, teacher._id);

  if (new Date(dueDate) <= new Date()) {
    throw ApiError.badRequest('Due date must be in the future');
  }

  const assignment = await Assignment.create({
    title,
    description,
    subject: subject._id,
    teacher: teacher._id,
    department: subject.department,
    semester: subject.semester,
    dueDate,
    maxMarks: maxMarks || 20,
    attachmentUrl,
  });

  const populated = await Assignment.findById(assignment._id).populate('subject', 'name code');
  res.status(201).json({
    success: true,
    message: 'Assignment created successfully',
    data: populated,
  });
});

export const updateAssignment = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw ApiError.notFound('Assignment not found');

  if (String(assignment.teacher) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only manage assignments created by you');
  }

  const { title, description, dueDate, maxMarks, attachmentUrl, isActive } = req.body;

  if (dueDate !== undefined) {
    if (new Date(dueDate) <= new Date()) {
      throw ApiError.badRequest('Due date must be in the future');
    }
    assignment.dueDate = dueDate;
  }
  if (title !== undefined) assignment.title = title;
  if (description !== undefined) assignment.description = description;
  if (maxMarks !== undefined) assignment.maxMarks = maxMarks;
  if (attachmentUrl !== undefined) assignment.attachmentUrl = attachmentUrl || undefined;
  if (isActive !== undefined) assignment.isActive = isActive;

  await assignment.save();

  const populated = await Assignment.findById(assignment._id).populate('subject', 'name code');
  res.json({
    success: true,
    message: 'Assignment updated successfully',
    data: populated,
  });
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw ApiError.notFound('Assignment not found');

  if (String(assignment.teacher) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only delete assignments created by you');
  }

  await Submission.deleteMany({ assignment: assignment._id });
  await assignment.deleteOne();

  res.json({ success: true, message: 'Assignment and its submissions deleted' });
});
