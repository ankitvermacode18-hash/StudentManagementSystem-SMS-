export const DEPARTMENTS = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE'];

export const DEPARTMENT_NAMES = {
  CSE: 'Computer Science & Engineering',
  IT: 'Information Technology',
  ECE: 'Electronics & Communication',
  EEE: 'Electrical & Electronics',
  ME: 'Mechanical Engineering',
  CE: 'Civil Engineering',
};

export const SEMESTER_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  value: n,
  label: `Semester ${n}`,
}));

export const SECTIONS = ['A', 'B', 'C', 'D'];

export const DESIGNATIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Lecturer',
];

export const PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Net Banking', 'Cheque'];

export const GRADE_VARIANTS = {
  O: 'success',
  'A+': 'success',
  A: 'info',
  'B+': 'info',
  B: 'neutral',
  C: 'warning',
  F: 'danger',
};

export const GRADE_SCALE = [
  { grade: 'O', range: '90–100', point: 10 },
  { grade: 'A+', range: '80–89', point: 9 },
  { grade: 'A', range: '70–79', point: 8 },
  { grade: 'B+', range: '60–69', point: 7 },
  { grade: 'B', range: '50–59', point: 6 },
  { grade: 'C', range: '40–49', point: 5 },
  { grade: 'F', range: 'Below 40', point: 0 },
];

export const FEE_STATUS_META = {
  paid: { label: 'Paid', variant: 'success' },
  partial: { label: 'Partially Paid', variant: 'warning' },
  pending: { label: 'Pending', variant: 'danger' },
};

export const SUBMISSION_STATUS_META = {
  submitted: { label: 'Submitted', variant: 'info' },
  late: { label: 'Late Submission', variant: 'warning' },
  graded: { label: 'Graded', variant: 'success' },
};

export const ATTENDANCE_STATUS_META = {
  present: { label: 'Present', variant: 'success' },
  absent: { label: 'Absent', variant: 'danger' },
};
