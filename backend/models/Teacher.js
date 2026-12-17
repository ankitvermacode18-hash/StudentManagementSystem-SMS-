import mongoose from 'mongoose';
import { DEPARTMENTS, DESIGNATIONS } from '../utils/constants.js';

const teacherSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9-]{3,20}$/, 'Employee ID must be 3-20 alphanumeric characters'],
    },
    department: {
      type: String,
      required: true,
      enum: { values: DEPARTMENTS, message: 'Invalid department' },
      uppercase: true,
    },
    designation: {
      type: String,
      required: true,
      enum: { values: DESIGNATIONS, message: 'Invalid designation' },
    },
    qualification: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      trim: true,
      match: [/^[0-9+\-\s()]{7,15}$/, 'Please provide a valid phone number'],
    },
    officeRoom: {
      type: String,
      trim: true,
      maxlength: 30,
    },
    joinedDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

teacherSchema.index({ department: 1 });

const Teacher = mongoose.model('Teacher', teacherSchema);
export default Teacher;
