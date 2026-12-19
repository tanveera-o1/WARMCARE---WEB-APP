// Cognito "Pre sign-up" trigger.
// Stops anyone from creating an ADMIN account (or an unknown role) by calling Cognito directly.
const ALLOWED = ['DONOR', 'NGO', 'SHELTER', 'VOLUNTEER'];

export const handler = async (event) => {
  const role = event.request.userAttributes['custom:role'];
  if (!ALLOWED.includes(role)) {
    throw new Error('Invalid role.');
  }
  return event; // email is verified by the code we send, so no auto-confirm here
};
