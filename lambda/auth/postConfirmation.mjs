// Cognito "Post confirmation" trigger.
// After the email code is verified, put the user in the Cognito GROUP that matches their role.
// Groups come from the server and show up in the ID token as "cognito:groups".
// Backend Lambdas (Phase 3) check this group, never a role sent by the browser.
import { CognitoIdentityProviderClient, AdminAddUserToGroupCommand } from '@aws-sdk/client-cognito-identity-provider';

const client = new CognitoIdentityProviderClient({});
const ALLOWED = ['DONOR', 'NGO', 'SHELTER', 'VOLUNTEER'];

export const handler = async (event) => {
  const role = event.request.userAttributes['custom:role'];
  if (ALLOWED.includes(role)) {
    await client.send(new AdminAddUserToGroupCommand({
      UserPoolId: event.userPoolId,
      Username: event.userName,
      GroupName: role,
    }));
  }
  return event;
};
