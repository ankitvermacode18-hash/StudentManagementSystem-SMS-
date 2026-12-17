import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import { getPagination, buildMeta, escapeRegex } from '../utils/helpers.js';

export const getAssignedClassFilters = async (teacherId) => {
  const subjects = await Subject.find({ teacher: teacherId }).select(
    'department semester name code'
  );
  return subjects;
};

export const buildAssignedStudentQuery = (teacherId, subjects) => {
  const classFilters = subjects.map((s) => ({
    department: s.department,
    semester: s.semester,
  }));

  return {
    $or: [{ classTeacher: teacherId }, ...classFilters],
  };
};

export const getAssignedStudents = async (teacherId, query = {}) => {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const subjects = await getAssignedClassFilters(teacherId);
  const baseQuery = buildAssignedStudentQuery(teacherId, subjects);

  const pipeline = [
    { $match: baseQuery },
    {
      $lookup: {
        from: 'users',
        localField: 'user',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: '$user' },
  ];

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    pipeline.push({
      $match: {
        $or: [{ 'user.name': regex }, { 'user.email': regex }, { enrollmentNo: regex }],
      },
    });
  }

  if (query.department) pipeline.push({ $match: { department: query.department } });
  if (query.semester) pipeline.push({ $match: { semester: Number(query.semester) } });

  pipeline.push(
    { $sort: { 'user.name': 1 } },
    {
      $facet: {
        data: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              _id: 1,
              enrollmentNo: 1,
              department: 1,
              semester: 1,
              section: 1,
              batch: 1,
              phone: 1,
              user: { _id: '$user._id', name: '$user.name', email: '$user.email' },
            },
          },
        ],
        meta: [{ $count: 'total' }],
      },
    }
  );

  const [result] = await Student.aggregate(pipeline);
  const total = result?.meta?.[0]?.total || 0;

  return {
    students: result?.data || [],
    meta: buildMeta({ page, limit, total }),
  };
};
