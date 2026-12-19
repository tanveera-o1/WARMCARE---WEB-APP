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
│   └── template.yaml
├── lambda/
│   └── api/
│       └── lib/
│           ├── db.mjs
│           ├── orgs.mjs
│           ├── rules.mjs
│           ├── http.mjs
│           └── router.mjs
└── README.md
```

---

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
