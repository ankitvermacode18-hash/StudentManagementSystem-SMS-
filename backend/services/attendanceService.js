import Attendance from '../models/Attendance.js';
import { round2 } from '../utils/grades.js';

export const getAttendanceBySubject = (studentId) =>
  Attendance.aggregate([
    { $match: { student: studentId } },
    {
      $group: {
        _id: '$subject',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      },
    },
    {
      $lookup: {
        from: 'subjects',
        localField: '_id',
        foreignField: '_id',
        as: 'subject',
      },
    },
    { $unwind: '$subject' },
    {
      $project: {
        _id: 0,
        subjectId: '$_id',
        name: '$subject.name',
        code: '$subject.code',
        credits: '$subject.credits',
        total: 1,
        present: 1,
        absent: { $subtract: ['$total', '$present'] },
        percentage: {
          $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 1],
        },
      },
    },
    { $sort: { name: 1 } },
  ]);

export const getOverallAttendance = async (studentId) => {
  const [summary] = await Attendance.aggregate([
    { $match: { student: studentId } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      },
    },
  ]);

  if (!summary) return { total: 0, present: 0, absent: 0, percentage: 0 };

  return {
    total: summary.total,
    present: summary.present,
    absent: summary.total - summary.present,
    percentage: round2((summary.present / summary.total) * 100),
  };
};

export const getMonthlyOverview = (studentId, months = 6) => {
  const start = new Date();
  start.setMonth(start.getMonth() - (months - 1));
  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  return Attendance.aggregate([
    { $match: { student: studentId, date: { $gte: start } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        month: '$_id',
        total: 1,
        present: 1,
        percentage: {
          $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 1],
        },
      },
    },
  ]);
};
