# Cognito

The stack in `aws/template.yaml` now creates the whole Cognito setup for you (user pool, app client, the 5 role groups, and the two security Lambdas in `lambda/auth/`). You do not need to click anything in the Cognito console.
Follow `AWS_DEPLOY_GUIDE.md`.

How roles stay safe:
- The website sends the chosen role at sign-up, but **`lambda/auth/preSignUp.mjs`** rejects ADMIN and unknown roles.
- **`lambda/auth/postConfirmation.mjs`** puts the user in the Cognito group of that role, on the server.
- Every API call reads the role from the signed token group, never from the request body.
