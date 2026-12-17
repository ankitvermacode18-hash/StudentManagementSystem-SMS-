import Semester from '../models/Semester.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listSemesters = asyncHandler(async (req, res) => {
  const { academicYear } = req.query;
  const filter = {};
  if (academicYear) filter.academicYear = academicYear;

  const semesters = await Semester.find(filter).sort({ number: 1, academicYear: 1 });
  res.json({ success: true, data: semesters });
});

export const createSemester = asyncHandler(async (req, res) => {
  const { number, academicYear, startDate, endDate, isActive } = req.body;

  const existing = await Semester.findOne({ number, academicYear });
  if (existing) {
    throw ApiError.conflict('A semester with this number and academic year already exists');
  }

  if (isActive) {
    await Semester.updateMany({}, { $set: { isActive: false } });
  }

  const semester = await Semester.create({ number, academicYear, startDate, endDate, isActive });
  res.status(201).json({
    success: true,
    message: 'Semester created successfully',
    data: semester,
  });
});

export const updateSemester = asyncHandler(async (req, res) => {
  const semester = await Semester.findById(req.params.id);
  if (!semester) throw ApiError.notFound('Semester not found');

  const { academicYear, startDate, endDate, isActive } = req.body;

  if (isActive === true) {
    await Semester.updateMany({ _id: { $ne: semester._id } }, { $set: { isActive: false } });
  }

  if (academicYear !== undefined) semester.academicYear = academicYear;
  if (startDate !== undefined) semester.startDate = startDate;
  if (endDate !== undefined) semester.endDate = endDate;
  if (isActive !== undefined) semester.isActive = isActive;

  await semester.save();
  res.json({ success: true, message: 'Semester updated successfully', data: semester });
});

export const deleteSemester = asyncHandler(async (req, res) => {
  const semester = await Semester.findById(req.params.id);
  if (!semester) throw ApiError.notFound('Semester not found');
  await semester.deleteOne();
  res.json({ success: true, message: 'Semester deleted successfully' });
});
