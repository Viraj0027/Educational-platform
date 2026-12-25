import axios from 'axios';

const api = axios.create({
    // The live site serves the API from its own address
    baseURL: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5001/api' : '/api'),
});

api.interceptors.request.use(config => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers['x-auth-token'] = token;
    }
    return config;
});

// The server ended this session (expired, password changed or account closed)
api.interceptors.response.use(undefined, err => {
    if (err.response?.status === 401 && localStorage.getItem('token')) {
        localStorage.removeItem('token');
        window.location.assign('/login?expired=1');
    }
    return Promise.reject(err);
});

export default api;
