import api from './api.js';

export const assignmentService = {
  list: (params) => api.get('/assignments', { params }),
  getById: (id) => api.get(`/assignments/${id}`),
  create: (payload) => api.post('/assignments', payload),
  update: (id, payload) => api.put(`/assignments/${id}`, payload),
  remove: (id) => api.delete(`/assignments/${id}`),
};
