export const COGNITO_POOL_ID = import.meta.env.VITE_COGNITO_USER_POOL_ID || '';
export const COGNITO_CLIENT_ID = import.meta.env.VITE_COGNITO_CLIENT_ID || '';
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const AWS_LOCATION_MAP_NAME = import.meta.env.VITE_AWS_LOCATION_MAP_NAME || '';
export const AWS_LOCATION_REGION = import.meta.env.VITE_AWS_LOCATION_REGION || 'ap-south-1';
export const AWS_LOCATION_API_KEY = import.meta.env.VITE_AWS_LOCATION_API_KEY || '';
// Real Cognito only when both values exist. Otherwise local dev mode.
export const USE_COGNITO = Boolean(COGNITO_POOL_ID && COGNITO_CLIENT_ID);
export const USE_API = Boolean(API_URL);
export const USE_AWS_LOCATION = Boolean(AWS_LOCATION_MAP_NAME && AWS_LOCATION_API_KEY);
