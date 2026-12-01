import axios from 'axios';

// Create axios instance with default config
const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001',
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 30000, // 30 seconds
    withCredentials: true, // Enable sending cookies with requests
});

// CSRF Token Management
let csrfToken: string | null = null;
let csrfTokenPromise: Promise<string> | null = null;

const fetchCsrfToken = async (): Promise<string> => {
    if (csrfToken) return csrfToken;
    if (csrfTokenPromise) return csrfTokenPromise;

    csrfTokenPromise = apiClient.get('/api/csrf-token')
        .then(response => {
            csrfToken = response.data.csrfToken;
            csrfTokenPromise = null;
            return csrfToken || '';
        })
        .catch(error => {
            console.error('Failed to fetch CSRF token', error);
            csrfTokenPromise = null;
            return '';
        });

    return csrfTokenPromise;
};

// Request interceptor - inject CSRF token
apiClient.interceptors.request.use(
    async (config) => {
        // Only add token for mutating requests (POST, PUT, DELETE, PATCH)
        const method = config.method?.toUpperCase();
        if (method && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
            const token = await fetchCsrfToken();
            if (token) {
                config.headers['x-csrf-token'] = token;
            }
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor - handle errors globally
apiClient.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error) => {
        // Handle specific error codes
        if (error.response) {
            switch (error.response.status) {
                case 401:
                    // Unauthorized - token in cookie is invalid/expired
                    // Don't log error for /auth/me endpoint - 401 is expected when not logged in
                    if (import.meta.env.DEV && !error.config?.url?.includes('/auth/me')) {
                        console.error('Unauthorized - please login again');
                    }
                    // Redirect will be handled by AuthContext
                    break;
                case 403:
                    if (import.meta.env.DEV) {
                        console.error('Forbidden - insufficient permissions');
                    }
                    // Retry on CSRF error (if error message indicates CSRF)
                    if (error.response.data?.error === 'CSRF Validation Failed') {
                        // Avoid infinite loops
                        if (error.config && !error.config._retry) {
                            error.config._retry = true;
                            csrfToken = null; // Clear invalid token
                            const newToken = await fetchCsrfToken();
                            error.config.headers['x-csrf-token'] = newToken;
                            return apiClient(error.config);
                        }
                    }
                    break;
                case 404:
                    if (import.meta.env.DEV) {
                        console.error('Resource not found');
                    }
                    break;
                case 500:
                    if (import.meta.env.DEV) {
                        console.error('Server error - please try again later');
                    }
                    break;
                default:
                    if (import.meta.env.DEV) {
                        console.error('An error occurred:', error.response.data.message || error.message);
                    }
            }
        } else if (error.request) {
            if (import.meta.env.DEV) {
                console.error('No response from server - check your connection');
            }
        } else {
            if (import.meta.env.DEV) {
                console.error('Request error:', error.message);
            }
        }

        return Promise.reject(error);
    }
);

export default apiClient;
