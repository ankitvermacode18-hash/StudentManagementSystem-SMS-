import api from './api.js';

export const resultService = {
  mine: () => api.get('/results/me'),
  forStudent: (studentId) => api.get(`/results/student/${studentId}`),
  subjectSheet: (subjectId) => api.get('/results/subject', { params: { subjectId } }),
  upload: (payload) => api.post('/results/upload', payload),
  update: (id, payload) => api.put(`/results/${id}`, payload),
  remove: (id) => api.delete(`/results/${id}`),
};
