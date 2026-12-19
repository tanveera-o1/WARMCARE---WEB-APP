import axios from 'axios';
import { API_URL } from '../config/env.js';
import { auth } from './auth/index.js';

/**
 * Shared HTTP client for Phase 3+ AWS API Gateway endpoints.
 * Automatically attaches the Cognito ID token when available.
 */
export const api = axios.create({
  baseURL: API_URL || undefined,
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const token = await auth.getIdToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
