# k6 Performance Testing Suite for a PPOB Aggregator API

A performance testing suite, built with [Grafana k6](https://grafana.com/docs/k6/latest/), for the
API of a PPOB (Payment Point Online Banking) aggregator: the kind of service that sells bill
payments and prepaid top-ups to merchants.

It shows one way to organise k6 tests for a payment API so that a team can maintain them:
endpoints, load shapes, thresholds and test data each live in their own place, and every test
that creates real transactions has to be confirmed explicitly before it runs.

> **Note:** the target API is private and can only be reached from approved networks. API
> addresses, credentials and test data are not part of this repository. You supply them through
> local environment files, which Git ignores.

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [Project structure](#project-structure)
- [Test types](#test-types)
- [Test suites](#test-suites)
- [Configuration](#configuration)
- [Safety](#safety)
- [Results and thresholds](#results-and-thresholds)
- [Network access](#network-access)
- [CI/CD](#cicd)
- [Adding an endpoint](#adding-an-endpoint)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)

## Features

- Smoke, stress, spike, breakpoint, duplicate-request and capacity tests
- Load shapes and thresholds configured through environment variables, with no hidden defaults
- A confirmation guard on every test that writes data
- Per-endpoint metrics, so results can be split and charted by endpoint
- Fails fast when a required setting is missing or still a placeholder
- A GitLab CI pipeline: smoke tests run automatically, heavy tests only on demand
- A runnable demo against Grafana's public test API, with no setup needed

## Quick start

You need [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/), Bash and `curl`. On
Windows, use Git Bash.

Run the demo:

```bash
cp .env.example .env.demo
scripts/run-k6.sh demo tests/demo-smoke.test.js
```

Every test runs the same way:

```bash
scripts/run-k6.sh <env-name> <test-file> [extra k6 args...]
```

The script loads `.env.<env-name>`, runs the test and saves a summary in `reports/`.

## Project structure

```text
config/      Settings, endpoint registry, load profiles and thresholds
lib/         HTTP client, result classification and helpers
scenarios/   Load shapes (smoke, stress, spike, breakpoint, constant rate)
services/    One function per API call, with its checks and metrics
tests/       Test entry points, one file per test
data/        Test datasets (placeholders only)
scripts/     Test runner and network check
reports/     Test summaries (ignored by Git)
docs/        Project brief
```

Each layer only depends on the layers below it:
`tests → scenarios / services / config → lib → config`.

## Test types

| Type | Question it answers |
|---|---|
| Smoke | Do access, test data and the script work? (1 user, 3 iterations) |
| Stress | How does the API behave as load increases step by step? |
| Spike | Does it survive a sudden burst of traffic, and recover afterwards? |
| Breakpoint | At what request rate does it stop meeting its limits? |
| Duplicate | What happens when identical requests arrive at the same time? |
| Capacity | How much steady load can it sustain while every request succeeds? |

Always run the smoke test first.

## Test suites

### Mini-app client API (current)

Uses a short-lived bearer token issued per merchant.

| Feature | Tests in `tests/client/` | Writes data |
|---|---|---|
| Product catalogue | `read-smoke`, `products-stress`, `products-spike`, `products-breakpoint` | No |
| Transaction list | `read-smoke`, `transactions-stress`, `transactions-spike`, `transactions-breakpoint` | No |
| Bill inquiry | `inquiry-smoke`, `inquiry-stress`, `inquiry-spike`, `inquiry-breakpoint` | No |
| Checkout | `checkout-smoke`, `checkout-duplicate` | **Yes** |

Health and metrics checks, which need no token, are in `tests/ops/ops-smoke.test.js`.

Checkout has no stress, spike or breakpoint test on purpose: every request creates a real
payment, so it is only tested at small volume.

### Merchant API v2 (legacy)

The previous API generation uses an API key. Its tests are kept so earlier results can be reproduced.

| Feature | Tests in `tests/_legacy/transaction/` | Writes data |
|---|---|---|
| Create transaction | `request-smoke`, `-stress`, `-spike`, `-breakpoint`, `-idempotency` | **Yes** |
| Create transaction, 3 request variants | `capacity-by-variant` | **Yes** |
| Transaction history | `history-smoke`, `-stress`, `-spike`, `-breakpoint` | No |
| Transaction status | `status-smoke`, `-stress`, `-spike`, `-breakpoint` | No |
| Bill inquiry | `inquiry-smoke`, `-stress`, `-spike`, `-breakpoint` | No |

## Configuration

All settings come from environment files. Start from the template:

```bash
cp .env.example .env.<env-name>
```

[.env.example](.env.example) explains each variable. Use a separate file for each API, because
they expect `BASE_URL` in a different form.

| Group | Variables |
|---|---|
| General | `BASE_URL`, `REQUEST_TIMEOUT`, `DEBUG`, `WHITELISTED_EGRESS_IP`, `IP_ECHO_URL` |
| Mini-app API | `MERCHANT_CODE`, `CLIENT_AUTH_TOKEN`, `SAMPLE_PRODUCT_CODE`, `INQUIRY_PAYLOAD_JSON`, `CHECKOUT_PAYLOAD_JSON` |
| Legacy API | `API_KEY_HEADER`, `API_KEY`, `CUSTOMER_NUMBER`, `PRODUCT_CODE` or `PRODUCT_ID`, `STATUS_REFERENCE_ID`, `INQUIRY_*`, `HISTORY_*`, `CAPACITY_*` |
| Load shapes | `STRESS_*`, `SPIKE_*`, `BREAKPOINT_*`, `IDEMPOTENCY_*` |

- Load shape values have no defaults. Agree on them with the team that owns the API.
- Fill in the files in `data/_legacy/` before running the capacity test.
- `DEBUG=1` logs full responses, which can contain customer data. Do not share that output.

### Access tokens

Mini-app tokens expire after 300 seconds and are valid for one test case. Get a new token for
every run and pass it on the command line, not in the environment file:

```bash
CLIENT_AUTH_TOKEN="<token>" scripts/run-k6.sh <env-name> tests/client/read-smoke.test.js
```

The whole run has to finish before the token expires, so keep load shapes under five minutes.

## Safety

Some tests create real transactions, even in a staging environment.

| Tests | Confirmation required |
|---|---|
| Checkout | `CHECKOUT_CONFIRM=yes` |
| Legacy `request-*` (including smoke) and `capacity-by-variant` | `STRESS_CONFIRM=yes` |

```bash
CHECKOUT_CONFIRM=yes CLIENT_AUTH_TOKEN="<token>" \
  scripts/run-k6.sh <env-name> tests/client/checkout-smoke.test.js
```

- Put confirmations on the command line only, never in an environment file.
- Agree on the test window and allowed volume with the API owners before running anything that writes data.
- Never load test production, or any endpoint the API owners have excluded.
- Never commit secrets: `.env` and `.env.*` are ignored by Git, except `.env.example`.

## Results and thresholds

Each feature records its own metrics, for example `products_server_error` and
`products_not_success`. The mini-app API is classified by HTTP status, the legacy API by the
business code in the response body. Legacy codes are listed in
[config/_legacy/response-codes.js](config/_legacy/response-codes.js).

| Test type | Fails or stops when |
|---|---|
| Smoke | Any check fails, p95 latency ≥ 1 s, or ≥ 1% of requests fail |
| Stress, spike | More than 50% server errors, or more than 50% client errors |
| Breakpoint | The above, or the configured p95 / error limit is crossed |
| Duplicate (legacy) | One request produces more than one transaction |

- Thresholds are defined in [config/thresholds.js](config/thresholds.js). The smoke values are
  starting points, not an agreed service level.
- When a breakpoint test stops with exit code 99, that is the result you are looking for, not an error.
- If `dropped_iterations` appears, the load generator ran out of virtual users: raise `STRESS_MAX_VUS`.

## Network access

The API only accepts requests from whitelisted IP addresses, reached through a VPN. Connect the
VPN, then check that your outgoing IP matches `WHITELISTED_EGRESS_IP`:

```bash
scripts/check-egress-ip.sh <env-name>
```

This sends one request to a public IP lookup service, which you can change with `IP_ECHO_URL`.

## CI/CD

[.gitlab-ci.yml](.gitlab-ci.yml) defines a GitLab pipeline:

| Stage | What runs | Trigger |
|---|---|---|
| validate | Outgoing IP check | Automatic |
| smoke | Health and metrics check | Automatic |
| smoke | Read-only client smoke test | Manual |
| performance | Load tests and checkout tests | Manual |

- The pipeline needs a self-hosted runner that is connected to the VPN. Shared runners do not
  have a whitelisted IP.
- Set `RUNNER_TAG` in the pipeline file, and store the settings from `.env.example` as protected
  CI/CD variables.
- The token and checkout confirmation are entered on the "Run pipeline" form for each run.
- The pipeline has not been run yet.

## Adding an endpoint

1. Register the path in `config/client-endpoints.js` or `config/ops-endpoints.js`, taken from the API specification.
2. Add a function in `services/` that makes the call and checks only documented response fields.
3. If it writes data, call `requireConfirmation()` at the top of the service file.
4. Add tests in `tests/`, reusing the shapes in `scenarios/` and the profiles in `config/`.
5. Check the script with `k6 inspect <test-file>`, then run a smoke test.

k6 has its own JavaScript runtime: npm packages and Node.js APIs are not available in test code.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Env file not found` | `cp .env.example .env.<env-name>` |
| `... wajib diisi` (required) | Add the missing variable to your environment file |
| `... masih placeholder` | Replace the `<...>` value |
| `Test ini membuat data nyata...` | The test writes data; see [Safety](#safety) |
| Timeouts or connection refused | VPN is off or your IP is not whitelisted; run `check-egress-ip.sh` |
| HTTP 401 on the mini-app API | The token expired or was already used; get a new one |
| Exit code 99 | A threshold was crossed; expected for breakpoint tests |

## Roadmap

- Response checks for the mini-app API, once its response format is documented
- A real duplicate-payment check for checkout
- Token refresh during a run
- Baseline, load and soak tests
- Container support, Grafana dashboards and a report template
