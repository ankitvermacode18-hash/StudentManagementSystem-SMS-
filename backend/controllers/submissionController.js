import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import Student from '../models/Student.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getStudentProfile, getTeacherProfile } from '../services/profileService.js';

export const submitAssignment = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);
  const { assignmentId, content, fileUrl } = req.body;

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) throw ApiError.notFound('Assignment not found');

  if (assignment.department !== student.department || assignment.semester !== student.semester) {
    throw ApiError.forbidden('This assignment is not part of your class');
  }

  if (!assignment.isActive) {
    throw ApiError.badRequest('This assignment has been closed and is no longer accepting submissions');
  }

  const now = new Date();
  const isLate = now > assignment.dueDate;

  let submission = await Submission.findOne({
    assignment: assignment._id,
    student: student._id,
  });
  let isNew = false;

  if (submission) {
    if (submission.status === 'graded') {
      throw ApiError.badRequest('This submission has already been graded and cannot be modified');
    }
    submission.content = content;
    submission.fileUrl = fileUrl || undefined;
    submission.submittedAt = now;
    submission.status = isLate ? 'late' : 'submitted';
    await submission.save();
  } else {
    submission = await Submission.create({
      assignment: assignment._id,
      student: student._id,
      content,
      fileUrl,
      submittedAt: now,
      status: isLate ? 'late' : 'submitted',
    });
    isNew = true;
  }

  res.status(isNew ? 201 : 200).json({
    success: true,
    message: isLate
      ? 'Assignment submitted (marked as late submission)'
      : 'Assignment submitted successfully',
    data: submission,
  });
});

export const listSubmissionsByAssignment = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const assignment = await Assignment.findById(req.params.assignmentId).populate(
    'subject',
    'name code'
  );
  if (!assignment) throw ApiError.notFound('Assignment not found');

  if (String(assignment.teacher) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only view submissions for your assignments');
  }

  const [students, submissions] = await Promise.all([
    Student.find({ department: assignment.department, semester: assignment.semester })
      .populate('user', 'name email')
      .select('user enrollmentNo section'),
    Submission.find({ assignment: assignment._id }),
  ]);

  const submissionMap = new Map(submissions.map((s) => [String(s.student), s]));

  const rows = students
    .map((student) => ({
      student: {
        _id: student._id,
        name: student.user.name,
        email: student.user.email,
        enrollmentNo: student.enrollmentNo,
        section: student.section,
      },
      submission: submissionMap.get(String(student._id)) || null,
    }))
    .sort((a, b) => a.student.name.localeCompare(b.student.name));

  const stats = {
    total: rows.length,
    submitted: rows.filter((r) => r.submission && r.submission.status === 'submitted').length,
    late: rows.filter((r) => r.submission && r.submission.status === 'late').length,
    graded: rows.filter((r) => r.submission && r.submission.status === 'graded').length,
    pending: rows.filter((r) => !r.submission).length,
  };

  res.json({
    success: true,
    data: { assignment, rows, stats },
  });
});

export const gradeSubmission = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const submission = await Submission.findById(req.params.id).populate('assignment');
  if (!submission || !submission.assignment) throw ApiError.notFound('Submission not found');

  if (String(submission.assignment.teacher) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only grade submissions for your assignments');
  }

  const { marksAwarded, feedback } = req.body;
  if (marksAwarded > submission.assignment.maxMarks) {
    throw ApiError.badRequest(
      `Marks cannot exceed the maximum marks (${submission.assignment.maxMarks})`
    );
  }

  submission.marksAwarded = marksAwarded;
  submission.feedback = feedback || undefined;
  submission.status = 'graded';
  submission.gradedAt = new Date();
  submission.gradedBy = teacher._id;
  await submission.save();

  res.json({
    success: true,
    message: 'Submission graded successfully',
    data: submission,
  });
});

export const getMySubmissions = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);
  const submissions = await Submission.find({ student: student._id })
    .populate({
      path: 'assignment',
      populate: { path: 'subject', select: 'name code' },
    })
    .sort({ submittedAt: -1 });

  res.json({ success: true, data: submissions });
});
