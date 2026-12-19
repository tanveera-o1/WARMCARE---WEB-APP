import { USE_COGNITO } from '../../config/env.js';
import { mockAuth } from './mockAuth.js';
import { cognitoAuth } from './cognitoAuth.js';

// The rest of the app only talks to this object, never to a specific adapter.
export const auth = USE_COGNITO ? cognitoAuth : mockAuth;
