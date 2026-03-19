import axios from 'axios';
import { apiEndpoints } from "../apiEndpoints";

// Access token management (in-memory)
let accessToken = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const clearAccessToken = () => {
  accessToken = null;
};

export const getAccessToken = () => accessToken;

const api = axios.create({
  baseURL: `${apiEndpoints.API_BASE_URL}`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to include token if present
api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers['Authorization'] = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;