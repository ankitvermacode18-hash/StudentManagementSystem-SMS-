import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const data = error.response?.data;
    const normalized = new Error(
      data?.message || error.message || 'Something went wrong. Please try again.'
    );
    normalized.status = error.response?.status;
    normalized.errors = data?.errors || [];
    normalized.isNetworkError = !error.response;
    return Promise.reject(normalized);
  }
);

export default api;
