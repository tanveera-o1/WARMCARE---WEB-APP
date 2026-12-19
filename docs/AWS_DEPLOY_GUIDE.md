# Deploy WarmCare to AWS (live website + real backend)

Everything below is created by one template (`aws/template.yaml`): **Cognito, API Gateway, Lambda, DynamoDB, S3, SNS, EventBridge, CloudWatch** (and optional CloudFront). Hosting uses **AWS Amplify**.

## 0. One-time setup on your laptop
1. AWS account (free tier is enough). Sign in to the console as a user that can create resources.
2. Install **AWS CLI** and **AWS SAM CLI**.
3. In PowerShell run `aws configure`. Paste an access key for an IAM user (create it in IAM > Users > Security credentials). Region: `ap-south-1`. **Never put this key in the project or on GitHub.**

## 1. Deploy the backend (about 5 minutes)
    .\scripts\deploy.ps1 -AlertEmail you@example.com

This builds and deploys the stack, then writes `.env` with 3 values (`VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_CLIENT_ID`, `VITE_API_URL`).
Check your email and click **Confirm subscription** (AWS SNS sends WarmCare alerts there).

## 2. Create your admin account
    .\scripts\create-admin.ps1 -Email you@example.com -Password "Admin@12345"

(Admins cannot register on the website. A pre-sign-up Lambda blocks that.)

## 3. Host the website on AWS Amplify
1. Push the project to GitHub (`.env` is already in `.gitignore`).
2. AWS Console > **AWS Amplify** > **Create new app** > GitHub > pick the repo and branch. Amplify reads `amplify.yml`.
3. **Environment variables**: add the 3 values from `.env`.
4. **Rewrites and redirects** > add: source `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>`, target `/index.html`, type `200 (Rewrite)`. (Needed so page refreshes work with React Router.)
5. Save and deploy. Your live link is `https://<branch>.<id>.amplifyapp.com`.

*Alternative, no GitHub:* `.\scripts\deploy.ps1 -UploadToS3` hosts the site on S3 + CloudFront and prints the URL.

## 4. Check it works (the demo)
1. Open the site, register a **Shelter**, an **NGO**, a **Donor** and a **Volunteer** (use 4 emails or plus-addresses like `you+ngo@gmail.com`). Confirm each with the emailed code.
2. Log in as admin > **Verify NGOs & shelters** > approve the NGO and the shelter.
3. Shelter: **Organisation profile** (set location) > **Requirements** > post a need for blankets.
4. NGO: **Organisation profile** (set location).
5. Donor: **Donate** 50 blankets (near the shelter, within 50 km).
6. NGO: **Incoming** > Accept > **Smart matching** > Allocate.
7. Volunteer: **Available pickups** > Claim > Mark delivered (add a photo).
8. Shelter: **Incoming deliveries** > Confirm receipt.
9. Donor: the donation shows Confirmed, with a timeline and notification.

## Cost
Everything is pay-per-use and free-tier friendly. To remove it all: `sam delete --stack-name warmcare --region ap-south-1` (empty the S3 buckets first).

## Troubleshooting
- **Login works but dashboard is empty / red error bar:** `VITE_API_URL` is missing or wrong in Amplify. Redeploy after changing environment variables.
- **"Your organisation is not verified yet":** the admin has not approved the NGO/shelter.
- **No verification email:** check spam. Cognito's built-in email is limited to ~50 per day.
- **CloudWatch:** AWS Console > CloudWatch > Log groups > `/aws/lambda/warmcare-...` shows every API error.
