import Fee from '../models/Fee.js';
import Student from '../models/Student.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildMeta, escapeRegex, getPagination } from '../utils/helpers.js';
import { getStudentProfile } from '../services/profileService.js';
import { round2 } from '../utils/grades.js';

const generateReceiptNo = () => {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(100 + Math.random() * 900);
  return `RCPT-${stamp}-${rand}`;
};

export const listFees = asyncHandler(async (req, res) => {
  const { studentId, semester, status, academicYear, search } = req.query;
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 10 });
  const filter = {};

  if (studentId) filter.student = studentId;
  if (semester) filter.semester = Number(semester);
  if (status) filter.status = status;
  if (academicYear) filter.academicYear = academicYear;

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    const matchedUsers = await User.find({
      role: 'student',
      $or: [{ name: regex }, { email: regex }],
    }).distinct('_id');
    const matchedStudents = await Student.find({
      $or: [{ user: { $in: matchedUsers } }, { enrollmentNo: regex }],
    }).distinct('_id');

    if (filter.student) {
      filter.student = {
        $in: matchedStudents.filter((id) => String(id) === String(filter.student)),
      };
    } else {
      filter.student = { $in: matchedStudents };
    }
  }

  const [fees, total] = await Promise.all([
    Fee.find(filter)
      .populate({
        path: 'student',
        select: 'enrollmentNo department semester user',
        populate: { path: 'user', select: 'name email' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Fee.countDocuments(filter),
  ]);

  res.json({ success: true, data: fees, meta: buildMeta({ page, limit, total }) });
});

export const getFeeStats = asyncHandler(async (req, res) => {
  const [stats] = await Fee.aggregate([
    {
      $group: {
        _id: null,
        totalBilled: { $sum: '$totalAmount' },
        totalCollected: { $sum: '$paidAmount' },
        totalRecords: { $sum: 1 },
        pendingRecords: {
          $sum: { $cond: [{ $ne: ['$status', 'paid'] }, 1, 0] },
        },
        fullyPaidRecords: {
          $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] },
        },
      },
    },
  ]);

  const result = stats || {
    totalBilled: 0,
    totalCollected: 0,
    totalRecords: 0,
    pendingRecords: 0,
    fullyPaidRecords: 0,
  };

  res.json({
    success: true,
    data: {
      totalBilled: round2(result.totalBilled),
      totalCollected: round2(result.totalCollected),
      totalPending: round2(result.totalBilled - result.totalCollected),
      totalRecords: result.totalRecords,
      pendingRecords: result.pendingRecords,
      fullyPaidRecords: result.fullyPaidRecords,
    },
  });
});

export const getMyFees = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);
  const fees = await Fee.find({ student: student._id }).sort({ semester: -1 });

  const summary = fees.reduce(
    (acc, fee) => {
      acc.total = round2(acc.total + fee.totalAmount);
      acc.paid = round2(acc.paid + fee.paidAmount);
      return acc;
    },
    { total: 0, paid: 0 }
  );
  summary.pending = round2(summary.total - summary.paid);

  res.json({ success: true, data: { fees, summary } });
});

export const createFee = asyncHandler(async (req, res) => {
  const { studentId, semester, academicYear, totalAmount, dueDate } = req.body;

  const student = await Student.findById(studentId);
  if (!student) throw ApiError.notFound('Student not found');

  const existing = await Fee.findOne({ student: studentId, semester, academicYear });
  if (existing) {
    throw ApiError.conflict('A fee record already exists for this student, semester and academic year');
  }

  const fee = await Fee.create({
    student: studentId,
    semester,
    academicYear,
    totalAmount,
    dueDate,
  });

  const populated = await Fee.findById(fee._id).populate({
    path: 'student',
    select: 'enrollmentNo department semester user',
    populate: { path: 'user', select: 'name email' },
  });

  res.status(201).json({
    success: true,
    message: 'Fee record created successfully',
    data: populated,
  });
});

export const updateFee = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw ApiError.notFound('Fee record not found');

  const { totalAmount, dueDate } = req.body;

  if (totalAmount !== undefined) {
    if (totalAmount < fee.paidAmount) {
      throw ApiError.badRequest(
        `Total amount cannot be less than the amount already paid (₹${fee.paidAmount})`
      );
    }
    fee.totalAmount = totalAmount;
  }
  if (dueDate !== undefined) fee.dueDate = dueDate;

  await fee.save();

  const populated = await Fee.findById(fee._id).populate({
    path: 'student',
    select: 'enrollmentNo department semester user',
    populate: { path: 'user', select: 'name email' },
  });

  res.json({ success: true, message: 'Fee record updated successfully', data: populated });
});

export const recordPayment = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw ApiError.notFound('Fee record not found');

  const { amount, method, transactionId, paidOn } = req.body;
  const remaining = round2(fee.totalAmount - fee.paidAmount);

  if (remaining <= 0) {
    throw ApiError.badRequest('This fee is already fully paid');
  }
  if (amount > remaining) {
    throw ApiError.badRequest(`Payment exceeds the pending amount (₹${remaining})`);
  }

  fee.payments.push({
    amount,
    method,
    transactionId: transactionId || undefined,
    paidOn: paidOn || new Date(),
    receiptNo: generateReceiptNo(),
  });

  await fee.save();

  const populated = await Fee.findById(fee._id).populate({
    path: 'student',
    select: 'enrollmentNo department semester user',
    populate: { path: 'user', select: 'name email' },
  });

  res.json({
    success: true,
    message: `Payment of ₹${amount} recorded successfully`,
    data: populated,
  });
});

export const deleteFee = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw ApiError.notFound('Fee record not found');

  if (fee.paidAmount > 0) {
    throw ApiError.badRequest('Cannot delete a fee record that has payments recorded');
  }

  await fee.deleteOne();
  res.json({ success: true, message: 'Fee record deleted successfully' });
});
