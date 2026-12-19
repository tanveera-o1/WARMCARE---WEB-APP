# Deploys the WarmCare backend to YOUR AWS account (Windows PowerShell).
# Needs: AWS CLI + AWS SAM CLI installed, and `aws configure` already done.
#   .\scripts\deploy.ps1 -AlertEmail you@example.com
#   .\scripts\deploy.ps1 -AlertEmail you@example.com -UploadToS3     (also hosts the site on S3 + CloudFront)
param(
  [string]$Region = 'ap-south-1',
  [string]$Stack = 'warmcare',
  [string]$AlertEmail = '',
  [switch]$UploadToS3
)
$ErrorActionPreference = 'Stop'
function Run($cmd) { Invoke-Expression $cmd; if ($LASTEXITCODE -ne 0) { throw "Failed: $cmd" } }

Run "sam build --template-file aws/template.yaml"
Run "sam deploy --stack-name $Stack --region $Region --resolve-s3 --capabilities CAPABILITY_IAM --no-confirm-changeset --no-fail-on-empty-changeset --parameter-overrides AlertEmail=$AlertEmail"

$out = aws cloudformation describe-stacks --stack-name $Stack --region $Region --query 'Stacks[0].Outputs' | ConvertFrom-Json
function O($k) { ($out | Where-Object OutputKey -eq $k).OutputValue }

@"
VITE_COGNITO_USER_POOL_ID=$(O 'UserPoolId')
VITE_COGNITO_CLIENT_ID=$(O 'UserPoolClientId')
VITE_API_URL=$(O 'ApiUrl')
"@ | Set-Content .env -Encoding ascii
Write-Host "`nBackend is live. Values saved to .env (never commit this file):" -ForegroundColor Green
Get-Content .env

if ($UploadToS3) {
  Run "npm install"
  Run "npm run build"
  Run "aws s3 sync dist/ s3://$(O 'WebsiteBucketName') --delete --region $Region"
  Write-Host "`nWebsite: $(O 'WebsiteUrl')  (CloudFront can take 5-15 minutes the first time)" -ForegroundColor Green
} else {
  Write-Host "`nNext: add those 3 values as Environment variables in AWS Amplify, then push to GitHub (see docs/AWS_DEPLOY_GUIDE.md)." -ForegroundColor Yellow
}
