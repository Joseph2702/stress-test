#!/usr/bin/env bash
# LEGACY: setup wizard for the retired PPOB v2 API (see services/client/ for the mini-app API).
# Usage: scripts/_legacy/setup-env.sh <env-name>     e.g. scripts/_legacy/setup-env.sh staging
#
# Asks for the values one by one and writes them into .env.<env-name> with correct
# quoting. Press Enter to keep the current value. The API key is not echoed.
# Values stay on this machine; the script sends nothing anywhere.
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 <env-name>" >&2
  exit 2
fi

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="${ROOT_DIR}/.env.$1"
if [ "$1" = "example" ]; then
  echo "Refusing to write secrets into .env.example (it is committed to Git)." >&2
  exit 2
fi
[ -f "${ENV_FILE}" ] || { echo "Env file not found: .env.$1" >&2; exit 2; }

# Temp file matches .env.* so it is git-ignored too
TMP_FILE="$(mktemp "${ROOT_DIR}/.env.tmp.XXXXXX")"
trap 'rm -f "${TMP_FILE}"' EXIT

save() {
  local quoted
  printf -v quoted '%q' "$2"
  NAME="$1" LINE="$1=${quoted}" awk '
    index($0, ENVIRON["NAME"] "=") == 1 { print ENVIRON["LINE"]; found = 1; next }
    { print }
    END { if (!found) print ENVIRON["LINE"] }
  ' "${ENV_FILE}" > "${TMP_FILE}"
  cat "${TMP_FILE}" > "${ENV_FILE}"
}

ask() {
  local name="$1" hint="$2" secret="${3:-}" value=""
  while true; do
    echo
    echo "${name} - ${hint}"
    if [ "${secret}" = "secret" ]; then
      read -r -s -p "> " value || true
      echo
    else
      read -r -p "> " value || true
    fi

    if [ -z "${value}" ]; then
      echo "(unchanged)"
      return
    fi
    if [[ "${value}" == \<* || "${value}" == *\> ]]; then
      echo "Remove the < > characters and try again."
      continue
    fi
    if [ "${name}" = "BASE_URL" ]; then
      value="${value%/}"
      if [[ ! "${value}" =~ ^https?:// || "${value}" == */api/* ]]; then
        echo "Must start with https:// and must not contain /api/... (example: https://<domain>/order)"
        continue
      fi
    fi
    save "${name}" "${value}"
    echo "saved"
    return
  done
}

ask BASE_URL "new system URL including /order, e.g. https://<domain>/order"
ask API_KEY_HEADER "NAME of the API key header"
ask API_KEY "VALUE of the API key (hidden while typing)" secret
ask CUSTOMER_NUMBER "test customer number"
ask PRODUCT_CODE "staging product code that needs no inquiry"

echo
if grep -qE '^[A-Z_]+=.*ISI_MANUAL' "${ENV_FILE}"; then
  echo "Still not filled:"
  grep -E '^[A-Z_]+=.*ISI_MANUAL' "${ENV_FILE}" | cut -d= -f1
  exit 1
fi
echo "All set. Next (creates 3 staging transactions):"
echo "  STRESS_CONFIRM=yes DEBUG=1 scripts/run-k6.sh $1 tests/_legacy/transaction/request-smoke.test.js"
