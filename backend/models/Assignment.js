import mongoose from 'mongoose';
import { DEPARTMENTS } from '../utils/constants.js';

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Assignment title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Assignment description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: true,
    },
    department: {
      type: String,
      required: true,
      enum: DEPARTMENTS,
      uppercase: true,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    maxMarks: {
      type: Number,
      default: 20,
      min: [1, 'Max marks must be greater than 0'],
      max: [100, 'Max marks cannot exceed 100'],
    },
    attachmentUrl: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

assignmentSchema.index({ department: 1, semester: 1, dueDate: 1 });
assignmentSchema.index({ teacher: 1 });
assignmentSchema.index({ subject: 1 });

assignmentSchema.virtual('isOverdue').get(function isOverdue() {
  return this.dueDate < new Date();
});

assignmentSchema.set('toJSON', { virtuals: true });
assignmentSchema.set('toObject', { virtuals: true });

const Assignment = mongoose.model('Assignment', assignmentSchema);
export default Assignment;
