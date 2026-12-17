import mongoose from 'mongoose';
import { DEPARTMENTS, SECTIONS } from '../utils/constants.js';

const studentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    enrollmentNo: {
      type: String,
      required: [true, 'Enrollment number is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9-]{4,20}$/, 'Enrollment number must be 4-20 alphanumeric characters'],
    },
    department: {
      type: String,
      required: true,
      enum: { values: DEPARTMENTS, message: 'Invalid department' },
      uppercase: true,
    },
    semester: {
      type: Number,
      required: true,
      min: [1, 'Semester must be between 1 and 8'],
      max: [8, 'Semester must be between 1 and 8'],
    },
    section: {
      type: String,
      enum: SECTIONS,
      default: 'A',
    },
    batch: {
      type: String,
      required: [true, 'Batch is required'],
      trim: true,
      match: [/^\d{4}-\d{4}$/, 'Batch must be in the format YYYY-YYYY'],
    },
    phone: {
      type: String,
      trim: true,
      match: [/^[0-9+\-\s()]{7,15}$/, 'Please provide a valid phone number'],
    },
    dob: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
    },
    address: {
      type: String,
      trim: true,
      maxlength: 250,
    },
    guardianName: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    guardianPhone: {
      type: String,
      trim: true,
      match: [/^[0-9+\-\s()]{7,15}$/, 'Please provide a valid phone number'],
    },
    classTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
    },
    admissionDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

studentSchema.index({ department: 1, semester: 1, section: 1 });
studentSchema.index({ classTeacher: 1 });

const Student = mongoose.model('Student', studentSchema);
export default Student;
