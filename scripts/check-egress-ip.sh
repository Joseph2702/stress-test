#!/usr/bin/env bash
# Usage: scripts/check-egress-ip.sh <env-name>
#        scripts/check-egress-ip.sh --ci     (CI: variables already exported by the
#                                              pipeline/runner, no .env.<name> file to source)
#
# Shows the public IP this machine currently egresses from and compares it with
# WHITELISTED_EGRESS_IP. Read-only; changes nothing.
#
# NOTE: this sends one request to a third-party IP echo service (IP_ECHO_URL),
# which will see your current egress IP. Override IP_ECHO_URL to use an internal one.
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 <env-name>|--ci" >&2
  exit 2
fi

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

if [ "$1" = "--ci" ]; then
  echo "CI mode: using variables already in the environment, not sourcing an .env file."
else
  ENV_FILE="${ROOT_DIR}/.env.$1"
  [ -f "${ENV_FILE}" ] || { echo "Env file not found: .env.$1" >&2; exit 2; }
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

IP_ECHO_URL="${IP_ECHO_URL:-https://api.ipify.org}"
CURRENT_IP="$(curl -fsS --max-time 10 "${IP_ECHO_URL}")"
echo "Current egress IP : ${CURRENT_IP}"

if [ -z "${WHITELISTED_EGRESS_IP:-}" ]; then
  echo "WHITELISTED_EGRESS_IP is not set in .env.$1 (nothing to compare)."
  exit 0
fi

echo "Whitelisted IP    : ${WHITELISTED_EGRESS_IP}"
if [ "${CURRENT_IP}" = "${WHITELISTED_EGRESS_IP}" ]; then
  echo "OK: egress IP matches the whitelist."
else
  echo "MISMATCH: requests will NOT come from the whitelisted IP." >&2
  exit 1
fi
