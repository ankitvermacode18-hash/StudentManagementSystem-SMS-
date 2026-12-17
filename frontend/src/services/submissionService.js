import api from './api.js';

export const submissionService = {
  submit: (payload) => api.post('/submissions', payload),
  byAssignment: (assignmentId) => api.get(`/submissions/assignment/${assignmentId}`),
  grade: (id, payload) => api.put(`/submissions/${id}/grade`, payload),
  mine: () => api.get('/submissions/me'),
};
