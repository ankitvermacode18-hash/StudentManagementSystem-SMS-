import Attendance from '../models/Attendance.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildMeta, getPagination, normalizeDate } from '../utils/helpers.js';
import { getStudentProfile, getTeacherProfile } from '../services/profileService.js';
import {
  getAttendanceBySubject,
  getMonthlyOverview,
  getOverallAttendance,
} from '../services/attendanceService.js';
import { round2 } from '../utils/grades.js';

const getOwnedSubject = async (subjectId, teacherId) => {
  const subject = await Subject.findById(subjectId);
  if (!subject) throw ApiError.notFound('Subject not found');
  if (String(subject.teacher) !== String(teacherId)) {
    throw ApiError.forbidden('You can only manage attendance for subjects assigned to you');
  }
  return subject;
};

const getClassStudents = async (subject) => {
  const students = await Student.find({
    department: subject.department,
    semester: subject.semester,
  })
    .populate('user', 'name email')
    .select('user enrollmentNo department semester section batch');
  return students.sort((a, b) => a.user.name.localeCompare(b.user.name));
};

export const markAttendance = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const { subjectId, date, records } = req.body;
  const subject = await getOwnedSubject(subjectId, teacher._id);

  const classStudents = await getClassStudents(subject);
  const validIds = new Set(classStudents.map((s) => String(s._id)));

  const invalid = records.filter((r) => !validIds.has(String(r.studentId)));
  if (invalid.length) {
    throw ApiError.badRequest(
      'Some students do not belong to the class for this subject. Refresh and try again.'
    );
  }

  const attendanceDate = normalizeDate(date);

  const operations = records.map((record) => ({
    updateOne: {
      filter: {
        student: record.studentId,
        subject: subject._id,
        date: attendanceDate,
      },
      update: {
        $set: {
          status: record.status,
          remarks: record.remarks || undefined,
          teacher: teacher._id,
        },
      },
      upsert: true,
    },
  }));

  await Attendance.bulkWrite(operations, { ordered: false });

  const present = records.filter((r) => r.status === 'present').length;

  res.json({
    success: true,
    message: `Attendance saved for ${subject.name} (${records.length} students)`,
    data: {
      subjectId: subject._id,
      date: attendanceDate,
      total: records.length,
      present,
      absent: records.length - present,
    },
  });
});

export const getClassAttendance = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const { subjectId, date } = req.query;

  if (!subjectId || !date) {
    throw ApiError.badRequest('subjectId and date are required');
  }

  const subject = await getOwnedSubject(subjectId, teacher._id);
  const attendanceDate = normalizeDate(date);
  const students = await getClassStudents(subject);

  const existing = await Attendance.find({
    subject: subject._id,
    date: attendanceDate,
  }).select('student status remarks');

  const existingMap = new Map(existing.map((a) => [String(a.student), a]));

  const rows = students.map((student) => {
    const record = existingMap.get(String(student._id));
    return {
      studentId: student._id,
      name: student.user.name,
      email: student.user.email,
      enrollmentNo: student.enrollmentNo,
      status: record ? record.status : null,
      remarks: record?.remarks || '',
      saved: Boolean(record),
    };
  });

  res.json({
    success: true,
    data: {
      subject: {
        _id: subject._id,
        name: subject.name,
        code: subject.code,
        department: subject.department,
        semester: subject.semester,
      },
      date: attendanceDate,
      marked: existing.length > 0,
      students: rows,
    },
  });
});

export const updateAttendance = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const record = await Attendance.findById(req.params.id);
  if (!record) throw ApiError.notFound('Attendance record not found');

  const subject = await Subject.findById(record.subject);
  if (!subject || String(subject.teacher) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only update attendance for your subjects');
  }

  record.status = req.body.status;
  if (req.body.remarks !== undefined) record.remarks = req.body.remarks || undefined;
  record.teacher = teacher._id;
  await record.save();

  res.json({ success: true, message: 'Attendance updated', data: record });
});

export const listAttendance = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const { subjectId, studentId, status, from, to, month } = req.query;
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });

  const filter = { teacher: teacher._id };
  if (subjectId) filter.subject = subjectId;
  if (studentId) filter.student = studentId;
  if (status) filter.status = status;

  if (month) {
    const [year, mon] = month.split('-').map(Number);
    filter.date = {
      $gte: new Date(year, mon - 1, 1),
      $lte: new Date(year, mon, 0, 23, 59, 59, 999),
    };
  } else if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = normalizeDate(from);
    if (to) filter.date.$lte = new Date(normalizeDate(to).getTime() + 24 * 60 * 60 * 1000 - 1);
  }

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .populate({ path: 'student', select: 'enrollmentNo user', populate: { path: 'user', select: 'name' } })
      .populate('subject', 'name code')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Attendance.countDocuments(filter),
  ]);

  res.json({ success: true, data: records, meta: buildMeta({ page, limit, total }) });
});

export const getMyAttendance = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);
  const { subjectId, month } = req.query;
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 15 });

  const filter = { student: student._id };
  if (subjectId) filter.subject = subjectId;
  if (month) {
    const [year, mon] = month.split('-').map(Number);
    filter.date = {
      $gte: new Date(year, mon - 1, 1),
      $lte: new Date(year, mon, 0, 23, 59, 59, 999),
    };
  }

  const [records, total, summary, bySubject, monthlyOverview] = await Promise.all([
    Attendance.find(filter)
      .populate('subject', 'name code credits')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit),
    Attendance.countDocuments(filter),
    getOverallAttendance(student._id),
    getAttendanceBySubject(student._id),
    getMonthlyOverview(student._id, 6),
  ]);

  res.json({
    success: true,
    data: {
      records,
      summary,
      bySubject,
      monthlyOverview,
    },
    meta: buildMeta({ page, limit, total }),
  });
});

export const getStudentAttendanceSummary = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  if (req.user.role === 'student') {
    const own = await getStudentProfile(req.user._id);
    if (String(own._id) !== String(studentId)) {
      throw ApiError.forbidden('You can only view your own attendance');
    }
  } else {
    const student = await Student.findById(studentId);
    if (!student) throw ApiError.notFound('Student not found');
  }

  const [summary, bySubject, monthlyOverview] = await Promise.all([
    getOverallAttendance(studentId),
    getAttendanceBySubject(studentId),
    getMonthlyOverview(studentId, 6),
  ]);

  res.json({
    success: true,
    data: { summary, bySubject, monthlyOverview },
  });
});

export const getSubjectAttendanceStats = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const { subjectId } = req.query;
  if (!subjectId) throw ApiError.badRequest('subjectId is required');

  const subject = await getOwnedSubject(subjectId, teacher._id);

  const stats = await Attendance.aggregate([
    { $match: { subject: subject._id } },
    {
      $group: {
        _id: '$student',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      },
    },
    {
      $lookup: {
        from: 'students',
        localField: '_id',
        foreignField: '_id',
        as: 'student',
      },
    },
    { $unwind: '$student' },
    {
      $lookup: {
        from: 'users',
        localField: 'student.user',
        foreignField: '_id',
        as: 'studentUser',
      },
    },
    { $unwind: '$studentUser' },
    {
      $project: {
        _id: 0,
        studentId: '$_id',
        name: '$studentUser.name',
        enrollmentNo: '$student.enrollmentNo',
        total: 1,
        present: 1,
        percentage: {
          $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 1],
        },
      },
    },
    { $sort: { percentage: -1 } },
  ]);

  const totals = stats.reduce(
    (acc, s) => {
      acc.total += s.total;
      acc.present += s.present;
      return acc;
    },
    { total: 0, present: 0 }
  );

  res.json({
    success: true,
    data: {
      subject: { _id: subject._id, name: subject.name, code: subject.code },
      overall: {
        total: totals.total,
        present: totals.present,
        percentage: totals.total ? round2((totals.present / totals.total) * 100) : 0,
      },
      students: stats,
    },
  });
});
