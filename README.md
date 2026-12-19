# WarmCare — Winter Relief & Donation Coordination Platform

**WarmCare** is a serverless, full-stack web application built on AWS that connects **Donors**, **NGOs**, **Shelters**, **Volunteers**, and **Admins** on a single platform to coordinate winter essentials (blankets, jackets, sweaters, socks, gloves, scarves) with real-time stock tracking, role-based access control, and transparent status transitions.

- **Live Demo:** https://warmcare-nx1uhl.amplify.app
- **Repository:** https://github.com/tanveera-o1/WARMCARE---WEB-APP
- **Region:** `ap-south-1` (Asia Pacific – Mumbai)

---

## Features by Role

| Role | Capabilities |
| :--- | :--- |
| **Donor** | Browse verified shelters & NGO campaigns, submit winter item donations, and track donation status. |
| **Shelter** | Manage shelter profile & location, post urgent winter requirements (`CRITICAL`, `HIGH`, `MEDIUM`), and toggle requirement status (`OPEN` / `CLOSED`). |
| **NGO** | Manage organization profile, launch and manage donation campaigns with target items and deadlines. |
| **Volunteer** | View assigned pickups/deliveries and update fulfillment progress. |
| **Admin** | Verify or suspend organizations/users, view all users & donations, resolve reported issues, and oversee platform integrity. |

---

## Architecture & AWS Services

WarmCare uses a fully serverless AWS architecture defined as Infrastructure as Code via **AWS SAM (`aws/template.yaml`)**:

- **AWS Amplify Hosting** — Serves the frontend web application (`warmcare-nx1uhl.amplify.app`).
- **Amazon Cognito** — User authentication and role-based user groups (`DONOR`, `NGO`, `SHELTER`, `VOLUNTEER`, `ADMIN`) with `PreSignUp` and `PostConfirmation` Lambda triggers.
- **Amazon API Gateway (HTTP API)** — Exposes REST endpoints routed to backend Lambda functions.
- **AWS Lambda (Node.js 22)** — Serverless business logic:
  - `DonationsFunction` — Donation lifecycle & atomic stock transitions
  - `OrganizationsFunction` — Profiles, shelter requirements, campaigns, issues, and admin verification actions
  - `MatchingFunction` — Matching donations to shelter needs
  - `PublicStatsFunction` — Public impact & inventory metrics
  - `DailyDigestFunction` — Scheduled digest notifications
- **Amazon DynamoDB** — Single-table design (`WarmCareMain`) using `PK` / `SK` composite keys with `GSI1` and `GSI2` indexes. Every donation status change uses **DynamoDB Transactions (`TransactWriteCommand`)** so donation status, stock counts, and stock movement history succeed or roll back atomically.
- **Amazon CloudWatch** — Centralized logging and debugging for all Lambda executions.

---

## Project Structure

```text
warmcare-web-app/
├── aws/
│   └── template.yaml          # AWS SAM / CloudFormation stack definition
├── lambda/
│   └── api/
│       └── lib/
│           ├── db.mjs         # DynamoDB DocumentClient helpers & transactional updates
│           ├── orgs.mjs       # Profiles, requirements, campaigns, issues & admin routes
│           ├── rules.mjs      # Validation, categories & stock delta rules
│           ├── http.mjs       # Response helpers & auth parsing
│           └── router.mjs     # Donation & matching routes
└── README.md

---

## Local Build & Deployment

### Prerequisites
- Node.js 22+
- AWS CLI configured with credentials
- AWS SAM CLI

### Deploy Backend (SAM)
```bash
sam build -t aws/template.yaml
sam deploy --stack-name warmcare --region ap-south-1 --resolve-s3 --capabilities CAPABILITY_IAM
