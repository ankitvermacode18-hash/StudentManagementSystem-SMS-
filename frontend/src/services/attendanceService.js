import api from './api.js';

export const attendanceService = {
  mark: (payload) => api.post('/attendance/mark', payload),
  classSheet: (params) => api.get('/attendance/class', { params }),
  update: (id, payload) => api.put(`/attendance/${id}`, payload),
  list: (params) => api.get('/attendance', { params }),
  mine: (params) => api.get('/attendance/me', { params }),
  summary: (studentId) => api.get(`/attendance/summary/${studentId}`),
  subjectStats: (subjectId) => api.get('/attendance/subject-stats', { params: { subjectId } }),
};
