#!/bin/bash
# Runs in GitHub Actions. Adds or removes a preview's sign-in addresses on the
# preview Cognito app client (Cognito doesn't accept wildcard addresses).
# Usage: preview-callback.sh add|remove|reset <host>
set -euo pipefail
ACTION="${1:?add|remove|reset}"
HOST="${2:-}"

CFG=$(aws ssm get-parameter --name /nerdcred/preview/config --query Parameter.Value --output text)
POOL=$(echo "$CFG" | jq -r .cognitoUserPoolId)
CLIENT=$(echo "$CFG" | jq -r .cognitoClientId)
CB="https://$HOST/api/auth/callback/cognito"
LO="https://$HOST/"

CUR=$(aws cognito-idp describe-user-pool-client --user-pool-id "$POOL" --client-id "$CLIENT" --query UserPoolClient)

NEW=$(echo "$CUR" | jq --arg a "$ACTION" --arg cb "$CB" --arg lo "$LO" '
  def edit(list; url):
    if $a == "add" then ((list // []) + [url] | unique)
    elif $a == "remove" then ((list // []) - [url])
    else [] end;
  {
    UserPoolId, ClientId, ClientName,
    RefreshTokenValidity, AccessTokenValidity, IdTokenValidity, TokenValidityUnits,
    ReadAttributes, WriteAttributes, ExplicitAuthFlows, SupportedIdentityProviders,
    AllowedOAuthFlows, AllowedOAuthScopes, AllowedOAuthFlowsUserPoolClient,
    PreventUserExistenceErrors, EnableTokenRevocation, AuthSessionValidity,
    CallbackURLs: (edit(.CallbackURLs; $cb) | if length == 0 then ["http://localhost:3000/api/auth/callback/cognito"] else . end),
    LogoutURLs: (edit(.LogoutURLs; $lo) | if length == 0 then ["http://localhost:3000/"] else . end)
  } | with_entries(select(.value != null))')

aws cognito-idp update-user-pool-client --cli-input-json "$NEW" >/dev/null
echo "Sign-in addresses updated ($ACTION ${HOST:-all})"
