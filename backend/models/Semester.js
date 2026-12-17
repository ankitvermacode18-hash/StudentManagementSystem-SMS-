import mongoose from 'mongoose';

const semesterSchema = new mongoose.Schema(
  {
    number: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true,
      match: [/^\d{4}-\d{4}$/, 'Academic year must be in the format YYYY-YYYY'],
    },
    startDate: Date,
    endDate: Date,
    isActive: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

semesterSchema.index({ number: 1, academicYear: 1 }, { unique: true });

const Semester = mongoose.model('Semester', semesterSchema);
export default Semester;
