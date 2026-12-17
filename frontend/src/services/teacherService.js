import api from './api.js';

export const teacherService = {
  dashboard: () => api.get('/teachers/me/dashboard'),
  myStudents: (params) => api.get('/teachers/me/students', { params }),
  updateMe: (payload) => api.put('/teachers/me', payload),
};
