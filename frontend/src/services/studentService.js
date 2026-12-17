import api from './api.js';

export const studentService = {
  dashboard: () => api.get('/students/me/dashboard'),
  updateMe: (payload) => api.put('/students/me', payload),
  list: (params) => api.get('/students', { params }),
  getById: (id) => api.get(`/students/${id}`),
  create: (payload) => api.post('/students', payload),
  update: (id, payload) => api.put(`/students/${id}`, payload),
  remove: (id) => api.delete(`/students/${id}`),
};
