import axios from 'axios';

// Configure base URL based on environment.
// In production, set REACT_APP_API_URL to your deployed backend host.
// Example: REACT_APP_API_URL=https://api.myapp.com

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
export { API_BASE };
