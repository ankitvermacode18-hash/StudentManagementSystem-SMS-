import Result from '../models/Result.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildTranscript } from '../services/resultService.js';
import { getStudentProfile, getTeacherProfile } from '../services/profileService.js';

const getOwnedSubject = async (subjectId, teacherId) => {
  const subject = await Subject.findById(subjectId);
  if (!subject) throw ApiError.notFound('Subject not found');
  if (String(subject.teacher) !== String(teacherId)) {
    throw ApiError.forbidden('You can only manage results for subjects assigned to you');
  }
  return subject;
};

export const uploadResults = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const { subjectId, academicYear, results } = req.body;
  const subject = await getOwnedSubject(subjectId, teacher._id);

  const eligibleStudents = await Student.find({
    department: subject.department,
    semester: subject.semester,
  }).distinct('_id');
  const validIds = new Set(eligibleStudents.map(String));

  const invalid = results.filter((r) => !validIds.has(String(r.studentId)));
  if (invalid.length) {
    throw ApiError.badRequest('Some students do not belong to the class for this subject');
  }

  let created = 0;
  let updated = 0;

  for (const entry of results) {
    const maxMarks = entry.maxMarks || 100;
    let result = await Result.findOne({
      student: entry.studentId,
      subject: subject._id,
      semester: subject.semester,
    });

    if (result) {
      result.marksObtained = entry.marksObtained;
      result.maxMarks = maxMarks;
      result.credits = subject.credits;
      result.academicYear = academicYear || result.academicYear;
      result.publishedBy = teacher._id;
      await result.save();
      updated += 1;
    } else {
      await Result.create({
        student: entry.studentId,
        subject: subject._id,
        semester: subject.semester,
        academicYear,
        marksObtained: entry.marksObtained,
        maxMarks,
        credits: subject.credits,
        publishedBy: teacher._id,
      });
      created += 1;
    }
  }

  res.json({
    success: true,
    message: `Results published: ${created} created, ${updated} updated`,
    data: { created, updated, total: results.length },
  });
});

export const updateResult = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const result = await Result.findById(req.params.id).populate('subject');
  if (!result) throw ApiError.notFound('Result not found');

  if (!result.subject || String(result.subject.teacher) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only update results for subjects assigned to you');
  }

  result.marksObtained = req.body.marksObtained;
  if (req.body.maxMarks !== undefined) result.maxMarks = req.body.maxMarks;
  result.publishedBy = teacher._id;
  await result.save();

  res.json({ success: true, message: 'Result updated successfully', data: result });
});

export const deleteResult = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const result = await Result.findById(req.params.id).populate('subject');
  if (!result) throw ApiError.notFound('Result not found');

  if (!result.subject || String(result.subject.teacher) !== String(teacher._id)) {
    throw ApiError.forbidden('You can only delete results for subjects assigned to you');
  }

  await result.deleteOne();
  res.json({ success: true, message: 'Result deleted successfully' });
});

export const getMyResults = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);
  const transcript = await buildTranscript(student._id);
  res.json({ success: true, data: transcript });
});

export const getStudentResults = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.studentId).populate('user', 'name email');
  if (!student) throw ApiError.notFound('Student not found');

  const transcript = await buildTranscript(student._id);
  res.json({
    success: true,
    data: {
      student: {
        _id: student._id,
        name: student.user.name,
        email: student.user.email,
        enrollmentNo: student.enrollmentNo,
        department: student.department,
        semester: student.semester,
      },
      transcript,
    },
  });
});

export const getSubjectResults = asyncHandler(async (req, res) => {
  const teacher = await getTeacherProfile(req.user._id);
  const { subjectId } = req.query;
  if (!subjectId) throw ApiError.badRequest('subjectId is required');

  const subject = await getOwnedSubject(subjectId, teacher._id);

  const [students, results] = await Promise.all([
    Student.find({ department: subject.department, semester: subject.semester })
      .populate('user', 'name email')
      .select('user enrollmentNo section'),
    Result.find({ subject: subject._id, semester: subject.semester }),
  ]);

  const resultMap = new Map(results.map((r) => [String(r.student), r]));

  const rows = students
    .map((student) => {
      const result = resultMap.get(String(student._id));
      return {
        studentId: student._id,
        name: student.user.name,
        email: student.user.email,
        enrollmentNo: student.enrollmentNo,
        section: student.section,
        result: result
          ? {
              _id: result._id,
              marksObtained: result.marksObtained,
              maxMarks: result.maxMarks,
              grade: result.grade,
              gradePoint: result.gradePoint,
            }
          : null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  res.json({
    success: true,
    data: {
      subject: {
        _id: subject._id,
        name: subject.name,
        code: subject.code,
        department: subject.department,
        semester: subject.semester,
        credits: subject.credits,
      },
      students: rows,
    },
  });
});
