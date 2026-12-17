#!/usr/bin/env bash
# Usage: scripts/run-k6.sh <env-name> <test-file> [extra k6 args...]
#        scripts/run-k6.sh ci:<label> <test-file> [extra k6 args...]
# Example: scripts/run-k6.sh demo tests/demo-smoke.test.js
#
# k6 does not read .env files, so this wrapper loads .env.<env-name> into the
# process environment (k6 exposes it as __ENV) and writes a JSON summary to reports/.
#
# In a pipeline, the variables are already in the environment (GitLab CI/CD variables) —
# no .env.<name> file to source. Use the "ci:<label>" env-name form to skip sourcing;
# <label> is only used to name the report file (e.g. ci:staging -> reports/ci-staging-...).
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <env-name>|ci:<label> <test-file> [extra k6 args...]" >&2
  exit 2
fi

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_NAME="$1"
TEST_FILE="$2"
shift 2

if [[ "${ENV_NAME}" == ci:* ]]; then
  ENV_NAME="ci-${ENV_NAME#ci:}"
  echo "CI mode: using variables already in the environment, not sourcing an .env file."
else
  ENV_FILE="${ROOT_DIR}/.env.${ENV_NAME}"
  if [ ! -f "${ENV_FILE}" ]; then
    echo "Env file not found: .env.${ENV_NAME} (copy .env.example first)" >&2
    exit 2
  fi
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
TEST_NAME="$(basename "${TEST_FILE}" .js)"
SUMMARY_FILE="${ROOT_DIR}/reports/${ENV_NAME}-${TEST_NAME}-${TIMESTAMP}.summary.json"

cd "${ROOT_DIR}"
exec k6 run --summary-export "${SUMMARY_FILE}" "$@" "${TEST_FILE}"
