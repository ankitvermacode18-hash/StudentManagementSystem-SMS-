import mongoose from 'mongoose';
import { DEPARTMENTS } from '../utils/constants.js';

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      maxlength: [120, 'Subject name cannot exceed 120 characters'],
    },
    code: {
      type: String,
      required: [true, 'Subject code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9-]{3,15}$/, 'Subject code must be 3-15 alphanumeric characters'],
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
      min: 1,
      max: 8,
    },
    credits: {
      type: Number,
      required: true,
      min: [1, 'Credits must be at least 1'],
      max: [6, 'Credits cannot exceed 6'],
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  { timestamps: true }
);

subjectSchema.index({ department: 1, semester: 1 });
subjectSchema.index({ teacher: 1 });

const Subject = mongoose.model('Subject', subjectSchema);
export default Subject;
