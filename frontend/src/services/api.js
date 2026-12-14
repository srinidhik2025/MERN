import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    const enriched = new Error(message);
    enriched.status = error.response?.status;
    enriched.code = error.response?.data?.code;
    enriched.details = error.response?.data?.details;
    return Promise.reject(enriched);
  }
);

export default api;
