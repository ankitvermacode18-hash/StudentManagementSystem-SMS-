import Result from '../models/Result.js';
import { computeCGPA, computeSGPA } from '../utils/grades.js';

export const buildTranscript = async (studentId) => {
  const results = await Result.find({ student: studentId })
    .populate('subject', 'name code credits department semester')
    .sort({ semester: 1, createdAt: 1 });

  const grouped = new Map();

  results.forEach((result) => {
    if (!result.subject) return;
    if (!grouped.has(result.semester)) grouped.set(result.semester, []);
    grouped.get(result.semester).push({
      _id: result._id,
      subject: {
        _id: result.subject._id,
        name: result.subject.name,
        code: result.subject.code,
      },
      marksObtained: result.marksObtained,
      maxMarks: result.maxMarks,
      percentage: Math.round((result.marksObtained / result.maxMarks) * 10000) / 100,
      credits: result.credits,
      grade: result.grade,
      gradePoint: result.gradePoint,
    });
  });

  const semesters = [...grouped.entries()]
    .sort(([a], [b]) => a - b)
    .map(([semester, semesterResults]) => ({
      semester,
      results: semesterResults,
      sgpa: computeSGPA(semesterResults),
      totalCredits: semesterResults.reduce((sum, r) => sum + r.credits, 0),
      earnedCredits: semesterResults
        .filter((r) => r.gradePoint > 0)
        .reduce((sum, r) => sum + r.credits, 0),
    }));

  const cgpa = computeCGPA(semesters);
  const totalCredits = semesters.reduce((sum, s) => sum + s.totalCredits, 0);
  const earnedCredits = semesters.reduce((sum, s) => sum + s.earnedCredits, 0);
  const latestSemester = semesters.length ? semesters[semesters.length - 1] : null;

  return {
    semesters,
    cgpa,
    totalCredits,
    earnedCredits,
    latestSGPA: latestSemester ? latestSemester.sgpa : 0,
    latestSemester: latestSemester ? latestSemester.semester : null,
  };
};
