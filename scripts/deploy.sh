#!/usr/bin/env bash
# macOS/Linux version of deploy.ps1.   ./scripts/deploy.sh you@example.com
set -euo pipefail
REGION=${REGION:-ap-south-1}; STACK=${STACK:-warmcare}; EMAIL=${1:-}
sam build --template-file aws/template.yaml
sam deploy --stack-name "$STACK" --region "$REGION" --resolve-s3 --capabilities CAPABILITY_IAM --no-confirm-changeset --no-fail-on-empty-changeset --parameter-overrides AlertEmail="$EMAIL"
o() { aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
printf "VITE_COGNITO_USER_POOL_ID=%s\nVITE_COGNITO_CLIENT_ID=%s\nVITE_API_URL=%s\n" "$(o UserPoolId)" "$(o UserPoolClientId)" "$(o ApiUrl)" > .env
echo "Saved .env:"; cat .env
