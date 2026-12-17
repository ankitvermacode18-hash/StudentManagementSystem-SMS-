import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import Fee from '../models/Fee.js';
import Result from '../models/Result.js';
import { getStudentProfile, getTeacherProfile } from './profileService.js';
import {
  getAttendanceBySubject,
  getOverallAttendance,
  getMonthlyOverview,
} from './attendanceService.js';
import { buildTranscript } from './resultService.js';
import { buildAssignedStudentQuery } from './teacherService.js';
import { normalizeDate } from '../utils/helpers.js';
import { round2 } from '../utils/grades.js';

export const getStudentDashboard = async (userId) => {
  const student = await getStudentProfile(userId);
  const now = new Date();

  const [
    subjects,
    attendanceBySubject,
    overallAttendance,
    transcript,
    allAssignments,
    submissions,
    fees,
    monthlyAttendance,
  ] = await Promise.all([
    Subject.find({ department: student.department, semester: student.semester })
      .populate({ path: 'teacher', populate: { path: 'user', select: 'name email' } })
      .sort({ name: 1 }),
    getAttendanceBySubject(student._id),
    getOverallAttendance(student._id),
    buildTranscript(student._id),
    Assignment.find({
      department: student.department,
      semester: student.semester,
      isActive: true,
    })
      .populate('subject', 'name code')
      .sort({ dueDate: 1 }),
    Submission.find({ student: student._id }).select(
      'assignment status marksAwarded submittedAt'
    ),
    Fee.find({ student: student._id }).sort({ semester: -1 }),
    getMonthlyOverview(student._id, 6),
  ]);

  const submissionByAssignment = new Map(
    submissions.map((s) => [String(s.assignment), s])
  );

  const pendingAssignments = allAssignments.filter(
    (a) => !submissionByAssignment.has(String(a._id))
  );
  const upcomingDeadlines = pendingAssignments.filter((a) => a.dueDate >= now);

  const feeSummary = fees.reduce(
    (acc, fee) => {
      acc.total = round2(acc.total + fee.totalAmount);
      acc.paid = round2(acc.paid + fee.paidAmount);
      return acc;
    },
    { total: 0, paid: 0 }
  );
  feeSummary.pending = round2(feeSummary.total - feeSummary.paid);

  const latestFee = fees[0] || null;
  const latestResults = transcript.semesters.length
    ? transcript.semesters[transcript.semesters.length - 1]
    : null;
  const activeBacklogs = transcript.semesters
    .flatMap((s) => s.results)
    .filter((r) => r.grade === 'F').length;

  return {
    student,
    stats: {
      attendance: overallAttendance,
      latestSGPA: transcript.latestSGPA,
      cgpa: transcript.cgpa,
      earnedCredits: transcript.earnedCredits,
      totalCredits: transcript.totalCredits,
      pendingAssignments: pendingAssignments.length,
      upcomingDeadlines: upcomingDeadlines.length,
      activeBacklogs,
      feeSummary,
      latestFeeStatus: latestFee ? latestFee.status : 'no-record',
      latestFeeDueDate: latestFee ? latestFee.dueDate : null,
    },
    attendanceBySubject,
    monthlyAttendance,
    sgpaTrend: transcript.semesters.map((s) => ({
      semester: `Sem ${s.semester}`,
      sgpa: s.sgpa,
      credits: s.totalCredits,
    })),
    latestResults,
    pendingList: pendingAssignments.slice(0, 5).map((a) => ({
      _id: a._id,
      title: a.title,
      subject: a.subject,
      dueDate: a.dueDate,
      maxMarks: a.maxMarks,
      isOverdue: a.dueDate < now,
    })),
    upcomingDeadlines: upcomingDeadlines.slice(0, 5).map((a) => ({
      _id: a._id,
      title: a.title,
      subject: a.subject,
      dueDate: a.dueDate,
      maxMarks: a.maxMarks,
    })),
    fees: { latest: latestFee, summary: feeSummary },
    subjects,
  };
};

export const getTeacherDashboard = async (userId) => {
  const teacher = await getTeacherProfile(userId);
  const teacherId = teacher._id;
  const now = new Date();
  const today = normalizeDate(now);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 6);

  const subjects = await Subject.find({ teacher: teacherId }).sort({ name: 1 });
  const subjectIds = subjects.map((s) => s._id);
  const students = await Student.find(buildAssignedStudentQuery(teacherId, subjects)).select(
    '_id'
  );

  const assignments = await Assignment.find({ teacher: teacherId }).select('_id title dueDate isActive');
  const assignmentIds = assignments.map((a) => a._id);

  const [
    pendingGrading,
    activeAssignmentsCount,
    attendanceTrend,
    todayAttendance,
    results,
    recentAssignments,
    todayMarkedSubjects,
  ] = await Promise.all([
    Submission.countDocuments({
      assignment: { $in: assignmentIds },
      status: { $ne: 'graded' },
    }),
    Assignment.countDocuments({
      teacher: teacherId,
      isActive: true,
      dueDate: { $gte: now },
    }),
    Attendance.aggregate([
      { $match: { teacher: teacherId, date: { $gte: weekAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: '$_id',
          percentage: {
            $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 1],
          },
        },
      },
    ]),
    Attendance.aggregate([
      { $match: { teacher: teacherId, date: today } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        },
      },
    ]),
    Result.aggregate([
      { $match: { subject: { $in: subjectIds } } },
      {
        $lookup: {
          from: 'subjects',
          localField: 'subject',
          foreignField: '_id',
          as: 'subjectDoc',
        },
      },
      { $unwind: '$subjectDoc' },
      {
        $project: {
          subjectId: '$subjectDoc._id',
          subjectName: '$subjectDoc.name',
          subjectCode: '$subjectDoc.code',
          percentage: {
            $multiply: [{ $divide: ['$marksObtained', '$maxMarks'] }, 100],
          },
        },
      },
    ]),
    Assignment.aggregate([
      { $match: { teacher: teacherId } },
      { $sort: { createdAt: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'subjects',
          localField: 'subject',
          foreignField: '_id',
          as: 'subject',
        },
      },
      { $unwind: { path: '$subject', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'submissions',
          localField: '_id',
          foreignField: 'assignment',
          as: 'submissions',
        },
      },
      {
        $project: {
          title: 1,
          dueDate: 1,
          isActive: 1,
          maxMarks: 1,
          semester: 1,
          department: 1,
          createdAt: 1,
          subject: { _id: '$subject._id', name: '$subject.name', code: '$subject.code' },
          submissionCount: { $size: '$submissions' },
          gradedCount: {
            $size: {
              $filter: {
                input: '$submissions',
                as: 's',
                cond: { $eq: ['$$s.status', 'graded'] },
              },
            },
          },
        },
      },
    ]),
    Attendance.distinct('subject', { teacher: teacherId, date: today }),
  ]);

  const buckets = [
    { range: '90-100', min: 90, count: 0, color: '#10b981' },
    { range: '75-89', min: 75, count: 0, color: '#3b82f6' },
    { range: '60-74', min: 60, count: 0, color: '#6366f1' },
    { range: '40-59', min: 40, count: 0, color: '#f59e0b' },
    { range: 'Below 40', min: 0, count: 0, color: '#ef4444' },
  ];

  results.forEach((r) => {
    const bucket = buckets.find((b) => r.percentage >= b.min);
    if (bucket) bucket.count += 1;
  });

  const subjectMap = new Map();
  results.forEach((r) => {
    const key = String(r.subjectId);
    if (!subjectMap.has(key)) {
      subjectMap.set(key, {
        subjectId: r.subjectId,
        name: r.subjectName,
        code: r.subjectCode,
        total: 0,
        totalPercentage: 0,
        passed: 0,
      });
    }
    const entry = subjectMap.get(key);
    entry.total += 1;
    entry.totalPercentage += r.percentage;
    if (r.percentage >= 40) entry.passed += 1;
  });

  const subjectPerformance = [...subjectMap.values()]
    .map((s) => ({
      subjectId: s.subjectId,
      name: s.name,
      code: s.code,
      total: s.total,
      avgPercentage: round2(s.totalPercentage / s.total),
      passPercentage: round2((s.passed / s.total) * 100),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const pendingTasks = [];

  if (pendingGrading > 0) {
    pendingTasks.push({
      type: 'grading',
      title: 'Ungraded submissions',
      description: `${pendingGrading} submission${pendingGrading > 1 ? 's are' : ' is'} awaiting evaluation`,
      link: '/teacher/assignments',
    });
  }

  const dueSoon = assignments.filter((a) => {
    const diff = a.dueDate.getTime() - now.getTime();
    return a.isActive && diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
  });
  dueSoon.slice(0, 3).forEach((a) => {
    pendingTasks.push({
      type: 'deadline',
      title: 'Assignment due soon',
      description: `"${a.title}" closes on ${a.dueDate.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      })}`,
      link: '/teacher/assignments',
    });
  });

  const markedToday = new Set(todayMarkedSubjects.map(String));
  subjects
    .filter((s) => !markedToday.has(String(s._id)))
    .slice(0, 3)
    .forEach((s) => {
      pendingTasks.push({
        type: 'attendance',
        title: 'Attendance not marked today',
        description: `${s.name} (${s.code}) has no attendance recorded for today`,
        link: '/teacher/attendance',
      });
    });

  const todayStats = todayAttendance[0];
  const todayPercent = todayStats
    ? round2((todayStats.present / todayStats.total) * 100)
    : null;

  return {
    teacher,
    stats: {
      totalStudents: students.length,
      totalSubjects: subjects.length,
      activeAssignments: activeAssignmentsCount,
      pendingGrading,
      attendanceTodayPercent: todayPercent,
      attendanceTodayMarked: Boolean(todayStats),
    },
    attendanceTrend,
    performanceDistribution: buckets.map(({ range, count, color }) => ({
      range,
      count,
      color,
    })),
    subjectPerformance,
    recentAssignments,
    pendingTasks,
    subjects: subjects.map((s) => ({
      _id: s._id,
      name: s.name,
      code: s.code,
      semester: s.semester,
      department: s.department,
    })),
  };
};
