import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

// Attach JWT token to admin requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401
// Auto-clear team session if team was deleted by admin (404 on team routes)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('adminToken')) {
      localStorage.removeItem('adminToken');
      window.location.href = '/admin/login';
    }

    // If a team API call returns 404, the team no longer exists — clear local session
    if (err.response?.status === 404 && localStorage.getItem('teamId')) {
      const url = err.config?.url || '';
      if (url.includes('/teams/')) {
        localStorage.removeItem('teamId');
        localStorage.removeItem('teamName');
        window.location.href = '/register';
      }
    }

    return Promise.reject(err);
  }
);

export default api;
