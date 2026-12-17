import api from './api.js';

export const feeService = {
  list: (params) => api.get('/fees', { params }),
  stats: () => api.get('/fees/stats'),
  mine: () => api.get('/fees/me'),
  create: (payload) => api.post('/fees', payload),
  update: (id, payload) => api.put(`/fees/${id}`, payload),
  recordPayment: (id, payload) => api.post(`/fees/${id}/payments`, payload),
  remove: (id) => api.delete(`/fees/${id}`),
};
