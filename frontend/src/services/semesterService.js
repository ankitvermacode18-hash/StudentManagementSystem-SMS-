import api from './api.js';

export const semesterService = {
  list: (params) => api.get('/semesters', { params }),
};
