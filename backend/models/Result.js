import mongoose from 'mongoose';
import { getGrade } from '../utils/grades.js';

const resultSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    academicYear: {
      type: String,
      trim: true,
      match: [/^\d{4}-\d{4}$/, 'Academic year must be in the format YYYY-YYYY'],
    },
    marksObtained: {
      type: Number,
      required: [true, 'Marks obtained is required'],
      min: [0, 'Marks cannot be negative'],
    },
    maxMarks: {
      type: Number,
      default: 100,
      min: [1, 'Max marks must be greater than 0'],
    },
    credits: {
      type: Number,
      required: true,
      min: 1,
    },
    grade: {
      type: String,
      enum: ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'],
    },
    gradePoint: {
      type: Number,
      min: 0,
      max: 10,
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
    },
  },
  { timestamps: true }
);

resultSchema.index({ student: 1, subject: 1, semester: 1 }, { unique: true });
resultSchema.index({ student: 1, semester: 1 });
resultSchema.index({ subject: 1, semester: 1 });

resultSchema.pre('save', function computeGrade(next) {
  if (this.isModified('marksObtained') || this.isModified('maxMarks') || this.isNew) {
    const percentage = (this.marksObtained / this.maxMarks) * 100;
    const { grade, gradePoint } = getGrade(percentage);
    this.grade = grade;
    this.gradePoint = gradePoint;
  }
  next();
});

resultSchema.pre('validate', function validateMarks(next) {
  if (this.maxMarks && this.marksObtained > this.maxMarks) {
    this.invalidate('marksObtained', 'Marks obtained cannot exceed max marks');
  }
  next();
});

const Result = mongoose.model('Result', resultSchema);
export default Result;
