import {
  CognitoUserPool, CognitoUser, CognitoUserAttribute, AuthenticationDetails,
} from 'amazon-cognito-identity-js';
import { COGNITO_POOL_ID, COGNITO_CLIENT_ID } from '../../config/env.js';

const pool = COGNITO_POOL_ID ? new CognitoUserPool({ UserPoolId: COGNITO_POOL_ID, ClientId: COGNITO_CLIENT_ID }) : null;
const userFor = (email) => new CognitoUser({ Username: email.trim().toLowerCase(), Pool: pool });

// Turn a Cognito ID token into our simple user object.
const fromSession = (session) => {
  const p = session.getIdToken().payload;
  const groups = p['cognito:groups'] || [];
  // Groups are set by the server (Phase 2 backend step), so they are safer than a client-written attribute.
  const role = groups[0] || p['custom:role'] || 'DONOR';
  return { id: p.sub, name: p.name, email: p.email, role };
};

export const cognitoAuth = {
  mode: 'cognito',
  signUp({ name, email, password, role }) {
    const attrs = [
      new CognitoUserAttribute({ Name: 'email', Value: email.trim().toLowerCase() }),
      new CognitoUserAttribute({ Name: 'name', Value: name.trim() }),
      new CognitoUserAttribute({ Name: 'custom:role', Value: role }),
    ];
    return new Promise((resolve, reject) =>
      pool.signUp(email.trim().toLowerCase(), password, attrs, null, (err) =>
        err ? reject(new Error(err.message)) : resolve({ needsConfirmation: true })));
  },
  confirm(email, code) {
    return new Promise((resolve, reject) =>
      userFor(email).confirmRegistration(code.trim(), true, (err) => (err ? reject(new Error(err.message)) : resolve(true))));
  },
  signIn(email, password) {
    const details = new AuthenticationDetails({ Username: email.trim().toLowerCase(), Password: password });
    return new Promise((resolve, reject) =>
      userFor(email).authenticateUser(details, {
        onSuccess: (session) => resolve(fromSession(session)),
        onFailure: (err) => reject(new Error(err.message)),
      }));
  },
  async signOut() { pool.getCurrentUser()?.signOut(); },
  getCurrentUser() {
    return new Promise((resolve) => {
      const u = pool.getCurrentUser();
      if (!u) return resolve(null);
      u.getSession((err, session) => (err || !session?.isValid() ? resolve(null) : resolve(fromSession(session))));
    });
  },
  // Phase 3 sends this token to API Gateway as the Authorization header.
  getIdToken() {
    return new Promise((resolve) => {
      const u = pool.getCurrentUser();
      if (!u) return resolve(null);
      u.getSession((err, s) => resolve(err || !s ? null : s.getIdToken().getJwtToken()));
    });
  },
};
