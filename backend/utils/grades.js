const GRADE_SCALE = [
  { min: 90, grade: 'O', gradePoint: 10, label: 'Outstanding' },
  { min: 80, grade: 'A+', gradePoint: 9, label: 'Excellent' },
  { min: 70, grade: 'A', gradePoint: 8, label: 'Very Good' },
  { min: 60, grade: 'B+', gradePoint: 7, label: 'Good' },
  { min: 50, grade: 'B', gradePoint: 6, label: 'Above Average' },
  { min: 40, grade: 'C', gradePoint: 5, label: 'Average' },
  { min: 0, grade: 'F', gradePoint: 0, label: 'Fail' },
];

export const getGrade = (percentage) => {
  const entry = GRADE_SCALE.find((g) => percentage >= g.min) || GRADE_SCALE[GRADE_SCALE.length - 1];
  return { grade: entry.grade, gradePoint: entry.gradePoint, label: entry.label };
};

export const GRADE_TABLE = GRADE_SCALE;

export const computeSGPA = (results) => {
  const valid = results.filter((r) => r.credits > 0);
  const totalCredits = valid.reduce((sum, r) => sum + r.credits, 0);
  if (!totalCredits) return 0;
  const weighted = valid.reduce((sum, r) => sum + r.gradePoint * r.credits, 0);
  return Math.round((weighted / totalCredits) * 100) / 100;
};

export const computeCGPA = (semesterResults) => {
  const all = semesterResults.flatMap((s) => s.results);
  const valid = all.filter((r) => r.credits > 0);
  const totalCredits = valid.reduce((sum, r) => sum + r.credits, 0);
  if (!totalCredits) return 0;
  const weighted = valid.reduce((sum, r) => sum + r.gradePoint * r.credits, 0);
  return Math.round((weighted / totalCredits) * 100) / 100;
};

export const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
