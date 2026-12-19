# Creates the first ADMIN account (admins cannot sign up from the website).
#   .\scripts\create-admin.ps1 -Email you@example.com -Password "Admin@12345"
param([Parameter(Mandatory)][string]$Email, [Parameter(Mandatory)][string]$Password, [string]$Region = 'ap-south-1', [string]$Stack = 'warmcare')
$ErrorActionPreference = 'Stop'
$pool = aws cloudformation describe-stacks --stack-name $Stack --region $Region --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" --output text
aws cognito-idp admin-create-user --user-pool-id $pool --region $Region --username $Email --message-action SUPPRESS --user-attributes Name=email,Value=$Email Name=email_verified,Value=true Name=name,Value=Admin Name=custom:role,Value=ADMIN
aws cognito-idp admin-set-user-password --user-pool-id $pool --region $Region --username $Email --password $Password --permanent
aws cognito-idp admin-add-user-to-group --user-pool-id $pool --region $Region --username $Email --group-name ADMIN
Write-Host "Admin ready. Log in at your site with $Email" -ForegroundColor Green
