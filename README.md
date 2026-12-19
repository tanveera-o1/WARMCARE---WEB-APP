# WarmCare

Turning winter donations into warmth for everyone. Built for AWS Winter Hacks 2026.

## Status: complete (frontend + AWS backend). Not yet deployed by us.

The code is finished and tested locally. It has **not been deployed to a real AWS account by the author**, so the first deploy may need small fixes. See `docs/AWS_DEPLOY_GUIDE.md`.

### Two modes
- **Local demo mode** (default, no `.env`): data lives in your browser. Good for design and demos on one laptop.
- **AWS mode** (set `VITE_API_URL`, `VITE_COGNITO_*`): every action goes through API Gateway to Lambda and DynamoDB. The screens reload from AWS every 15 seconds, so many people see the same live data.

### How the five AWS pieces you asked for are used
| Service | Used for |
|---|---|
| **Amplify** | Hosts the React site (`amplify.yml`) with a live HTTPS link |
| **API Gateway + Lambda** | All backend routes: donations, matching data, pickups, requirements, campaigns, issues, admin |
| **DynamoDB** | Users, donations, shelters, NGOs, requirements, campaigns, issues, inventory and stock history |
| **S3** | Private donation and delivery-proof photos (signed upload and view links) |
| **Cognito** | Sign-up, email verification, login, role groups |
| SNS / EventBridge / CloudWatch | Email alerts, daily reminders (critical needs, pickups waiting over 24 h), error alarm |

### What the backend guarantees
- Roles come from the Cognito token group. The browser cannot grant itself a role.
- NGOs and shelters must be verified by an admin before they can act.
- Donation steps must go in order (Submitted, Accepted, Allocated, Picked up, Delivered, Confirmed).
- Two volunteers can never claim the same pickup (conditional write).
- Every step updates donation + stock + stock history in one DynamoDB transaction. Stock cannot go below zero.
- No table scans for normal screens (indexes GSI1 by status/type, GSI2 by donor/shelter).

### Tests
    npm run test:api    # 8 backend tests (roles, atomic claim, stock, verification)
    npm run test:e2e    # frontend + backend flow with 6 users, 11 checks
These use an in-memory database, so they do not prove the DynamoDB expressions. The first real deploy does.

### Known limits
- In-app notifications are built from donation history. SNS emails go to the alert address, not to each user.
- Manual "adjust inventory" works only in local mode. In AWS mode stock comes from the donation ledger.
- Bedrock assistant, Rekognition and QR verification were not built.
- Volunteer "my tasks" and shelter lists filter by status queries, which is fine for hundreds of donations but should get its own index for thousands.

## Run it

    npm install
    npm run dev      # open the link shown in the terminal
    npm run build    # production build

### Quick demo accounts (local dev mode)

On the `/login` page you can 1-click fill demo accounts for every role:

- Donor: `donor@warmcare.test` / `Donor@1234`
- NGO: `ngo@warmcare.test` / `Ngo@1234`
- Shelter: `shelter@warmcare.test` / `Shelter@1234`
- Volunteer: `volunteer@warmcare.test` / `Volunteer@1234`
- Admin: `admin@warmcare.test` / `Admin@1234`

## Folders

- `src/components` reusable UI, modals, timelines, photo picker, and landing page
- `src/layouts` dashboard sidebar, top bar, and live notifications popover
- `src/pages` role dashboards (`DonorViews`, `NgoViews`, `ShelterViews`, `VolunteerViews`, `AdminViews`)
- `src/config` roles, catalog categories, statuses, and env flags
- `src/services` auth adapters, reactive local persistence store, and Axios API client
- `lambda/` & `aws/` Cognito triggers, Phase 3 API Lambda handlers, and SAM template
  
