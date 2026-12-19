# WarmCare — Winter Relief & Donation Coordination Platform

*Turning winter struggles into warmth, one donation at a time.*

WarmCare is a serverless platform that brings **Donors, NGOs, Shelters, Volunteers, and Admins** together to make winter donations more organized, accessible, and transparent.

From donating winter essentials to tracking shelter requirements and managing deliveries, WarmCare makes every contribution count.

<!-- **[Live Demo](https://warmcare-nx1uhl.amplify.app) · [GitHub Repository](https://github.com/tanveera-o1/WARMCARE---WEB-APP)** -->
- **Live Demo:** https://warmcare-nx1uhl.amplify.app
- **Repository:** https://github.com/tanveera-o1/WARMCARE---WEB-APP
- **Region:** `ap-south-1` (Asia Pacific – Mumbai)
  
---

## What Makes WarmCare Special?

- **Easy Donations:** Donate blankets, jackets, sweaters, socks, gloves, scarves, and other winter essentials.
- **Real-Time Tracking:** Follow donation progress and stock availability.
- **Smart Matching:** Connect donations with shelter requirements.
- **Urgent Requirements:** Shelters can highlight critical needs (`CRITICAL`, `HIGH`, `MEDIUM`).
- **Transparent Management:** Track donations and manage activities through role-based dashboards.
- **Secure Access:** Dedicated permissions for every user role.

---

## Platform Roles

| Role | Capabilities |
| :--- | :--- |
| Donor | Donate winter essentials and track contributions. |
| Shelter | Post urgent requirements and manage inventory. |
| NGO | Organize campaigns and manage donations. |
| Volunteer | Handle pickups, deliveries, and fulfillment. |
| Admin | Verify users, monitor donations, and manage the platform. |

---

## AWS Architecture

Built using a **serverless AWS architecture** designed for scalability, reliability, and efficient resource management. Infrastructure is managed using **AWS SAM (Infrastructure as Code)**.

| AWS Service | Purpose |
| :--- | :--- |
| AWS Amplify | Frontend hosting |
| Amazon Cognito | Authentication and role management |
| Amazon API Gateway | Backend API endpoints |
| AWS Lambda | Serverless business logic |
| Amazon DynamoDB | Database and transactional stock management |
| Amazon CloudWatch | Logging and monitoring |

> **Technical Highlight:** DynamoDB Transactions ensure donation status, stock counts, and stock movement history remain consistent during updates.

---

## Tech Stack

| Category | Technologies |
| :--- | :--- |
| Frontend | React, JavaScript, CSS |
| Backend | Node.js 22, AWS Lambda |
| Database | Amazon DynamoDB |
| Authentication | Amazon Cognito |
| Cloud & Deployment | AWS Amplify, API Gateway, AWS SAM |
| Monitoring | Amazon CloudWatch |

---

## Project Structure

```text
warmcare-web-app/
├── aws/
│   └── template.yaml            # AWS SAM / CloudFormation stack definition
├── lambda/
│   └── api/
│       └── lib/
│           ├── db.mjs           # DynamoDB DocumentClient helpers & transactions
│           ├── orgs.mjs         # Profiles, requirements, campaigns, issues & admin routes
│           ├── rules.mjs        # Validation, categories & stock delta rules
│           ├── http.mjs         # HTTP response helpers & auth parsing
│           └── router.mjs       # Donation & matching API routes
├── scripts/
│   ├── create-admin.ps1         # Script to seed the admin Cognito user
│   ├── deploy.ps1               # Windows deployment script
│   ├── deploy.sh                # Unix deployment script
│   ├── e2e-entry.js             # End-to-end test entry point
│   └── e2e-wiring.mjs           # End-to-end wiring checks
├── src/
│   ├── App.jsx                  # Main React router & app entry
│   ├── main.jsx                 # React DOM bootstrap
│   ├── index.css                # Tailwind & global styles
│   ├── demoData.js              # Sample/fallback demo data
│   ├── components/
│   │   ├── auth/
│   │   │   ├── AuthShell.jsx    # Shared layout for login/register
│   │   │   └── ProtectedRoute.jsx # Role-based route guard
│   │   ├── landing/
│   │   │   └── Landing.jsx      # Public landing page
│   │   └── ui/
│   │       ├── Badge.jsx
│   │       ├── DonationTimeline.jsx
│   │       ├── EmptyState.jsx
│   │       ├── IssueModal.jsx
│   │       ├── LiveNeedsMap.jsx
│   │       ├── Logo.jsx
│   │       ├── Modal.jsx
│   │       ├── PhotoPicker.jsx
│   │       └── StatCard.jsx
│   ├── config/
│   │   ├── catalog.js           # Winter item categories
│   │   ├── env.js               # Environment configuration
│   │   └── roles.js             # Role definitions & permissions
│   ├── context/
│   │   └── AuthContext.jsx      # Global auth state provider
│   ├── layouts/
│   │   └── DashboardLayout.jsx  # Sidebar & header shell for dashboards
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   └── dashboards/
│   │       ├── AdminViews.jsx
│   │       ├── DonorViews.jsx
│   │       ├── NgoViews.jsx
│   │       ├── OrgProfile.jsx
│   │       ├── RolePage.jsx
│   │       ├── ShelterViews.jsx
│   │       └── VolunteerViews.jsx
│   ├── services/
│   │   ├── api.js               # API Gateway client
│   │   ├── stats.js             # Public stats service
│   │   ├── store.js             # App state / data store
│   │   └── auth/
│   │       ├── cognitoAuth.js   # Amazon Cognito integration
│   │       ├── index.js
│   │       └── mockAuth.js      # Local mock auth fallback
│   └── utils/
│       ├── geocode.js           # Location & mapping helpers
│       └── validators.js        # Form & input validation
└── README.md
```

## Run & Deploy

### Prerequisites
- Node.js 22+
- AWS CLI configured with credentials
- AWS SAM CLI

### Deploy Backend

```bash
sam build -t aws/template.yaml

sam deploy --stack-name warmcare --region ap-south-1 --resolve-s3 --capabilities CAPABILITY_IAM
```

---

## Live Application

**[Explore WarmCare →](https://warmcare-nx1uhl.amplify.app)**

---

## Created By

**Tanvira Husen Shaikh**

*Building technology that creates real-world impact.*
