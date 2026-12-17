import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import Subject from '../models/Subject.js';
import Semester from '../models/Semester.js';
import Attendance from '../models/Attendance.js';
import Result from '../models/Result.js';
import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import Fee from '../models/Fee.js';

const mulberry32 = (seed) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const rand = mulberry32(20261217);
const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const addMinutes = (date, minutes) => new Date(date.getTime() + minutes * 60 * 1000);

const TEACHER_PASSWORD = 'Teacher@123';
const STUDENT_PASSWORD = 'Student@123';

const teachersData = [
  {
    name: 'Dr. Ananya Sharma',
    email: 'ananya.sharma@campus.edu',
    employeeId: 'T-CSE-001',
    department: 'CSE',
    designation: 'Associate Professor',
    qualification: 'Ph.D. in Computer Science, IIT Delhi',
    phone: '9810012345',
    officeRoom: 'C-204',
  },
  {
    name: 'Prof. Rajesh Verma',
    email: 'rajesh.verma@campus.edu',
    employeeId: 'T-CSE-002',
    department: 'CSE',
    designation: 'Assistant Professor',
    qualification: 'M.Tech in Software Engineering, NIT Trichy',
    phone: '9810012346',
    officeRoom: 'C-206',
  },
  {
    name: 'Dr. Meera Iyer',
    email: 'meera.iyer@campus.edu',
    employeeId: 'T-CSE-003',
    department: 'CSE',
    designation: 'Professor',
    qualification: 'Ph.D. in Machine Learning, IISc Bangalore',
    phone: '9810012347',
    officeRoom: 'C-201',
  },
];

const studentsData = [
  { name: 'Aarav Mehta', email: 'aarav.mehta@campus.edu', enrollmentNo: 'CSE2024001', ability: 84, attendance: 0.93, gender: 'male' },
  { name: 'Diya Patel', email: 'diya.patel@campus.edu', enrollmentNo: 'CSE2024002', ability: 91, attendance: 0.96, gender: 'female' },
  { name: 'Vivaan Reddy', email: 'vivaan.reddy@campus.edu', enrollmentNo: 'CSE2024003', ability: 68, attendance: 0.78, gender: 'male' },
  { name: 'Ananya Nair', email: 'ananya.nair@campus.edu', enrollmentNo: 'CSE2024004', ability: 88, attendance: 0.91, gender: 'female' },
  { name: 'Ishaan Gupta', email: 'ishaan.gupta@campus.edu', enrollmentNo: 'CSE2024005', ability: 74, attendance: 0.82, gender: 'male' },
  { name: 'Kavya Krishnan', email: 'kavya.krishnan@campus.edu', enrollmentNo: 'CSE2024006', ability: 93, attendance: 0.97, gender: 'female' },
  { name: 'Arjun Singh', email: 'arjun.singh@campus.edu', enrollmentNo: 'CSE2024007', ability: 59, attendance: 0.72, gender: 'male' },
  { name: 'Meera Joshi', email: 'meera.joshi@campus.edu', enrollmentNo: 'CSE2024008', ability: 80, attendance: 0.88, gender: 'female' },
  { name: 'Rohan Deshmukh', email: 'rohan.deshmukh@campus.edu', enrollmentNo: 'CSE2024009', ability: 71, attendance: 0.85, gender: 'male' },
  { name: 'Sara Khan', email: 'sara.khan@campus.edu', enrollmentNo: 'CSE2024010', ability: 86, attendance: 0.9, gender: 'female' },
  { name: 'Aditya Rao', email: 'aditya.rao@campus.edu', enrollmentNo: 'CSE2024011', ability: 64, attendance: 0.69, gender: 'male' },
  { name: 'Nisha Verma', email: 'nisha.verma@campus.edu', enrollmentNo: 'CSE2024012', ability: 78, attendance: 0.87, gender: 'female' },
  { name: 'Kabir Malhotra', email: 'kabir.malhotra@campus.edu', enrollmentNo: 'CSE2024013', ability: 82, attendance: 0.9, gender: 'male' },
  { name: 'Riya Bansal', email: 'riya.bansal@campus.edu', enrollmentNo: 'CSE2024014', ability: 76, attendance: 0.84, gender: 'female' },
];

const currentSubjects = [
  { name: 'Database Management Systems', code: 'CSE501', credits: 4, teacherIndex: 0, description: 'Relational modelling, SQL, normalization, transactions and indexing.' },
  { name: 'Operating Systems', code: 'CSE502', credits: 4, teacherIndex: 0, description: 'Processes, scheduling, memory management, file systems and concurrency.' },
  { name: 'Computer Networks', code: 'CSE503', credits: 3, teacherIndex: 0, description: 'Layered network architecture, TCP/IP, routing and network security.' },
  { name: 'Software Engineering', code: 'CSE504', credits: 3, teacherIndex: 1, description: 'Software processes, requirements, design, testing and project management.' },
  { name: 'Web Technologies', code: 'CSE505', credits: 4, teacherIndex: 1, description: 'Modern full-stack web development with React, Node.js and REST APIs.' },
  { name: 'Machine Learning', code: 'CSE506', credits: 4, teacherIndex: 2, description: 'Supervised and unsupervised learning, model evaluation and applications.' },
];

const historicalSubjects = [
  { name: 'Data Structures', code: 'CSE301', credits: 4, semester: 3 },
  { name: 'Object Oriented Programming', code: 'CSE302', credits: 4, semester: 3 },
  { name: 'Discrete Mathematics', code: 'CSE303', credits: 3, semester: 3 },
  { name: 'Digital Logic Design', code: 'CSE304', credits: 3, semester: 3 },
  { name: 'Computer Organization', code: 'CSE305', credits: 4, semester: 3 },
  { name: 'Design and Analysis of Algorithms', code: 'CSE401', credits: 4, semester: 4 },
  { name: 'Theory of Computation', code: 'CSE402', credits: 3, semester: 4 },
  { name: 'Microprocessors and Interfacing', code: 'CSE403', credits: 3, semester: 4 },
  { name: 'Probability and Statistics', code: 'CSE404', credits: 4, semester: 4 },
  { name: 'Computer Graphics', code: 'CSE405', credits: 3, semester: 4 },
];

const seed = async () => {
  await connectDB();

  console.log('Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Student.deleteMany({}),
    Teacher.deleteMany({}),
    Subject.deleteMany({}),
    Semester.deleteMany({}),
    Attendance.deleteMany({}),
    Result.deleteMany({}),
    Assignment.deleteMany({}),
    Submission.deleteMany({}),
    Fee.deleteMany({}),
  ]);

  const now = new Date();
  const today = startOfDay(now);
  const academicYear = '2026-2027';
  const currentAY = '2026-2027';
  const previousAY = '2025-2026';

  console.log('Seeding semesters...');
  const oddMonths = { start: [2026, 6, 1], end: [2026, 11, 20] };
  const evenMonths = { start: [2027, 0, 5], end: [2027, 4, 30] };
  await Semester.insertMany(
    [1, 2, 3, 4, 5, 6, 7, 8].map((number) => {
      const isOdd = number % 2 === 1;
      const range = isOdd ? oddMonths : evenMonths;
      return {
        number,
        academicYear,
        startDate: new Date(range.start[0], range.start[1], range.start[2]),
        endDate: new Date(range.end[0], range.end[1], range.end[2]),
        isActive: number === 5,
      };
    })
  );

  console.log('Seeding teachers...');
  const teacherDocs = [];
  for (const t of teachersData) {
    const user = await User.create({
      name: t.name,
      email: t.email,
      password: TEACHER_PASSWORD,
      role: 'teacher',
    });
    const teacher = await Teacher.create({
      user: user._id,
      employeeId: t.employeeId,
      department: t.department,
      designation: t.designation,
      qualification: t.qualification,
      phone: t.phone,
      officeRoom: t.officeRoom,
      joinedDate: new Date(2019, 6, 15),
    });
    teacherDocs.push(teacher);
  }

  console.log('Seeding subjects...');
  const subjectDocs = [];
  for (const s of currentSubjects) {
    const subject = await Subject.create({
      name: s.name,
      code: s.code,
      department: 'CSE',
      semester: 5,
      credits: s.credits,
      teacher: teacherDocs[s.teacherIndex]._id,
      description: s.description,
    });
    subjectDocs.push(subject);
  }

  const historicalSubjectDocs = [];
  for (const s of historicalSubjects) {
    const subject = await Subject.create({
      name: s.name,
      code: s.code,
      department: 'CSE',
      semester: s.semester,
      credits: s.credits,
    });
    historicalSubjectDocs.push(subject);
  }

  console.log('Seeding students...');
  const studentDocs = [];
  for (const s of studentsData) {
    const user = await User.create({
      name: s.name,
      email: s.email,
      password: STUDENT_PASSWORD,
      role: 'student',
    });
    const student = await Student.create({
      user: user._id,
      enrollmentNo: s.enrollmentNo,
      department: 'CSE',
      semester: 5,
      section: 'A',
      batch: '2024-2028',
      phone: `98${randInt(10000000, 99999999)}`,
      gender: s.gender,
      dob: new Date(2005, randInt(0, 11), randInt(1, 28)),
      address: pick([
        '12 MG Road, Bengaluru, Karnataka',
        '45 Park Street, Kolkata, West Bengal',
        '78 Anna Nagar, Chennai, Tamil Nadu',
        '23 Banjara Hills, Hyderabad, Telangana',
        '9 Koregaon Park, Pune, Maharashtra',
      ]),
      guardianName: pick(['Suresh', 'Ramesh', 'Anita', 'Sunita', 'Vikram', 'Deepa']) + ' ' + s.name.split(' ')[1],
      guardianPhone: `97${randInt(10000000, 99999999)}`,
      classTeacher: teacherDocs[0]._id,
      admissionDate: new Date(2024, 7, 1),
    });
    studentDocs.push(student);
  }

  console.log('Seeding historical results (semesters 3 & 4)...');
  const resultDocs = [];
  const sem3Subjects = historicalSubjectDocs.filter((s) => s.semester === 3);
  const sem4Subjects = historicalSubjectDocs.filter((s) => s.semester === 4);

  studentsData.forEach((s, i) => {
    [sem3Subjects, sem4Subjects].forEach((subjectList, listIdx) => {
      const semester = listIdx === 0 ? 3 : 4;
      subjectList.forEach((subject) => {
        let marks = clamp(Math.round(s.ability + (rand() * 22 - 11)), 36, 98);
        if (i === 6 && semester === 3 && subject.code === 'CSE301') marks = 34;
        resultDocs.push({
          student: studentDocs[i]._id,
          subject: subject._id,
          semester,
          academicYear: previousAY,
          marksObtained: marks,
          maxMarks: 100,
          credits: subject.credits,
          publishedBy: teacherDocs[0]._id,
        });
      });
    });
  });

  for (const doc of resultDocs) {
    await Result.create(doc);
  }

  console.log('Seeding attendance (last 6 weeks)...');
  const attendanceSubjects = subjectDocs.filter((s) =>
    ['CSE501', 'CSE502', 'CSE505', 'CSE506'].includes(s.code)
  );
  const attendanceOps = [];

  for (let offset = 42; offset >= 1; offset -= 1) {
    const date = addDays(today, -offset);
    if (date.getDay() === 0) continue;

    attendanceSubjects.forEach((subject) => {
      studentDocs.forEach((student, i) => {
        const present = rand() < studentsData[i].attendance;
        attendanceOps.push({
          student: student._id,
          subject: subject._id,
          teacher: subject.teacher,
          date,
          status: present ? 'present' : 'absent',
        });
      });
    });
  }
  await Attendance.insertMany(attendanceOps);
  console.log(`  ${attendanceOps.length} attendance records`);

  console.log('Seeding assignments & submissions...');
  const findSubject = (code) => subjectDocs.find((s) => s.code === code);

  const assignmentDefs = [
    {
      title: 'ER Diagram for Library Management System',
      description:
        'Design a complete ER diagram for a university library system. Identify all entities, relationships, cardinalities and participation constraints. Submit a PDF export with a short explanation of design decisions.',
      code: 'CSE501',
      dueDate: addDays(now, 3),
      maxMarks: 20,
    },
    {
      title: 'SQL Query Optimization Case Study',
      description:
        'Given the sample schema discussed in class, write 5 analytical queries, run EXPLAIN on each and propose indexing strategies to improve performance. Include before/after observations.',
      code: 'CSE501',
      dueDate: addDays(now, 10),
      maxMarks: 25,
    },
    {
      title: 'Normalization Worksheet',
      description:
        'Normalize the given unnormalized relation up to 3NF. Show each step (1NF, 2NF, 3NF) with functional dependencies and justify every decomposition.',
      code: 'CSE501',
      dueDate: addDays(now, -6),
      maxMarks: 10,
    },
    {
      title: 'Responsive Portfolio with React',
      description:
        'Build a responsive personal portfolio using React and Tailwind CSS. It must include a projects section, contact form validation and mobile navigation. Submit a GitHub repository link with a README.',
      code: 'CSE505',
      dueDate: addDays(now, 5),
      maxMarks: 30,
    },
    {
      title: 'REST API Design Document',
      description:
        'Design REST endpoints for a college event management portal. Document resources, HTTP methods, status codes, request/response schemas and authentication strategy.',
      code: 'CSE505',
      dueDate: addDays(now, -2),
      maxMarks: 20,
    },
    {
      title: 'Linear Regression from Scratch',
      description:
        'Implement simple and multiple linear regression using NumPy only. Compare your results with scikit-learn on the provided dataset and submit a notebook with plots and observations.',
      code: 'CSE506',
      dueDate: addDays(now, 8),
      maxMarks: 25,
    },
    {
      title: 'SRS Document for Campus App',
      description:
        'Prepare a software requirements specification for a mobile campus application. Cover functional requirements, non-functional requirements, use cases and a feasibility analysis.',
      code: 'CSE504',
      dueDate: addDays(now, 12),
      maxMarks: 25,
    },
  ];

  const assignmentDocs = [];
  for (const a of assignmentDefs) {
    const subject = findSubject(a.code);
    const doc = await Assignment.create({
      title: a.title,
      description: a.description,
      subject: subject._id,
      teacher: subject.teacher,
      department: 'CSE',
      semester: 5,
      dueDate: a.dueDate,
      maxMarks: a.maxMarks,
    });
    assignmentDocs.push(doc);
  }

  const normalization = assignmentDocs.find((a) => a.title === 'Normalization Worksheet');
  const restApi = assignmentDocs.find((a) => a.title === 'REST API Design Document');

  const submissionDocs = [];
  const normalizationFeedback = [
    'Well structured normalization steps with clear justification.',
    'Good work. Functional dependencies are correctly identified.',
    'Nice attempt, but the 3NF decomposition needs more explanation.',
  ];
  const restFeedback = ['Clear API design with consistent naming conventions.'];

  studentDocs.forEach((student, i) => {
    if (i < 10) {
      const isGraded = i < 8;
      submissionDocs.push({
        assignment: normalization._id,
        student: student._id,
        content:
          'Attached the complete normalization worksheet. Converted the unnormalized relation to 1NF, removed partial dependencies for 2NF and eliminated transitive dependencies for 3NF.',
        submittedAt: addMinutes(normalization.dueDate, -randInt(60, 2000)),
        status: isGraded ? 'graded' : 'submitted',
        marksAwarded: isGraded ? randInt(7, 10) : undefined,
        feedback: isGraded ? pick(normalizationFeedback) : undefined,
        gradedAt: isGraded ? addMinutes(normalization.dueDate, 300) : undefined,
        gradedBy: isGraded ? normalization.teacher : undefined,
      });
    }

    if (i < 6) {
      const late = i === 0 || i === 3;
      const graded = i === 1 || i === 4;
      submissionDocs.push({
        assignment: restApi._id,
        student: student._id,
        content:
          'REST API design document for the college event management portal with resource modelling, endpoint definitions, status codes and JWT authentication flow.',
        submittedAt: late
          ? addMinutes(restApi.dueDate, 60 * 20)
          : addMinutes(restApi.dueDate, -randInt(120, 1500)),
        status: graded ? 'graded' : late ? 'late' : 'submitted',
        marksAwarded: graded ? randInt(14, 19) : undefined,
        feedback: graded ? pick(restFeedback) : undefined,
        gradedAt: graded ? addMinutes(restApi.dueDate, 400) : undefined,
        gradedBy: graded ? restApi.teacher : undefined,
      });
    }
  });

  await Submission.insertMany(submissionDocs);

  console.log('Seeding fee records...');
  const feePerSemester = 45000;
  const methods = ['UPI', 'Net Banking', 'Card', 'Cash'];
  let receiptCounter = 1;
  const nextReceipt = (year) => `RCPT-${year}-${String(receiptCounter++).padStart(4, '0')}`;

  for (let i = 0; i < studentDocs.length; i += 1) {
    const student = studentDocs[i];

    await Fee.create({
      student: student._id,
      semester: 3,
      academicYear: previousAY,
      totalAmount: feePerSemester,
      dueDate: new Date(2025, 7, 10),
      payments: [
        {
          amount: feePerSemester,
          paidOn: new Date(2025, 7, randInt(1, 9)),
          method: pick(methods),
          transactionId: `TXN${randInt(100000, 999999)}`,
          receiptNo: nextReceipt('2025'),
        },
      ],
    });

    await Fee.create({
      student: student._id,
      semester: 4,
      academicYear: previousAY,
      totalAmount: feePerSemester,
      dueDate: new Date(2026, 0, 10),
      payments: [
        {
          amount: 20000,
          paidOn: new Date(2025, 11, randInt(20, 28)),
          method: pick(methods),
          transactionId: `TXN${randInt(100000, 999999)}`,
          receiptNo: nextReceipt('2025'),
        },
        {
          amount: feePerSemester - 20000,
          paidOn: new Date(2026, 0, randInt(2, 9)),
          method: pick(methods),
          transactionId: `TXN${randInt(100000, 999999)}`,
          receiptNo: nextReceipt('2026'),
        },
      ],
    });

    const pattern = i === 0 ? 1 : i % 5;
    const dueDate = i === 0 ? addDays(now, 12) : addDays(now, i % 7 === 0 ? -5 : 15);
    const payments = [];

    if (pattern === 0 || pattern === 4) {
      payments.push({
        amount: 25000,
        paidOn: addDays(now, -20),
        method: pick(methods),
        transactionId: `TXN${randInt(100000, 999999)}`,
        receiptNo: nextReceipt('2026'),
      });
      payments.push({
        amount: feePerSemester - 25000,
        paidOn: addDays(now, -6),
        method: pick(methods),
        transactionId: `TXN${randInt(100000, 999999)}`,
        receiptNo: nextReceipt('2026'),
      });
    } else if (pattern === 1 || pattern === 3) {
      payments.push({
        amount: pattern === 1 ? 25000 : 30000,
        paidOn: addDays(now, -randInt(5, 25)),
        method: pick(methods),
        transactionId: `TXN${randInt(100000, 999999)}`,
        receiptNo: nextReceipt('2026'),
      });
    }

    await Fee.create({
      student: student._id,
      semester: 5,
      academicYear: currentAY,
      totalAmount: feePerSemester,
      dueDate,
      payments,
    });
  }

  console.log('\nSeed completed successfully.');
  console.log('-----------------------------------------------');
  console.log(`Teachers: ${teacherDocs.length} | Students: ${studentDocs.length}`);
  console.log(`Subjects: ${subjectDocs.length + historicalSubjectDocs.length} | Attendance: ${attendanceOps.length}`);
  console.log(`Assignments: ${assignmentDocs.length} | Submissions: ${submissionDocs.length}`);
  console.log('\nDemo accounts:');
  console.log(`  Teacher : ananya.sharma@campus.edu / ${TEACHER_PASSWORD}`);
  console.log(`  Teacher : rajesh.verma@campus.edu / ${TEACHER_PASSWORD}`);
  console.log(`  Teacher : meera.iyer@campus.edu   / ${TEACHER_PASSWORD}`);
  console.log(`  Student : aarav.mehta@campus.edu  / ${STUDENT_PASSWORD}`);
  console.log(`  Student : diya.patel@campus.edu   / ${STUDENT_PASSWORD}`);
  console.log('-----------------------------------------------');
};

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
    process.exit();
  });
