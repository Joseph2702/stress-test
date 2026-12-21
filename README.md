# K6 Performance Testing — VIA PPOB Aggregator

Performance testing framework ([Grafana k6](https://grafana.com/docs/k6/latest/)) for the VIA
PPOB (Payment Point Online Banking) Aggregator re-engineering project. It covers two
generations of the API:

| Suite | API | Auth | Location |
|---|---|---|---|
| **Mini-app client** (current) | `/api/v1/mini-app/<merchant_code>/...` | `Authorization: Bearer <JWT>` | `tests/client/`, `tests/ops/` |
| **PPOB Merchant v2** (legacy) | `/api/v2/transaction/...` | API key header | `tests/_legacy/transaction/` |

> **This is a financial system.** Some tests create real transactions, even on staging.
> Read [Safety rules](#safety-rules) before running anything other than the demo.

## Contents

- [Status and known issues](#status-and-known-issues)
- [Safety rules](#safety-rules)
- [Quick start](#quick-start)
- [Project structure](#project-structure)
- [Configuration](#configuration)
- [Load shapes and thresholds](#load-shapes-and-thresholds)
- [Mini-app client API](#mini-app-client-api)
- [Legacy PPOB v2 API](#legacy-ppob-v2-api)
- [Network access](#network-access)
- [CI/CD](#cicd)
- [Adding an endpoint](#adding-an-endpoint)
- [Troubleshooting](#troubleshooting)
- [Not implemented yet](#not-implemented-yet)

## Status and known issues

| Area | Smoke | Stress / spike / breakpoint | Notes |
|---|---|---|---|
| Ops (health, metrics) | Ready | — | No auth |
| Products, transactions | Ready | Ready | Read-only |
| Inquiry (mini-app) | Needs payload | Needs payload | Request body not documented yet |
| Checkout | Needs payload | Not built, on purpose | `checkout-duplicate` also needs the payload |
| Legacy create transaction | Ready | Ready | Writes data; also has duplicate and capacity tests |
| Legacy history, status | Ready | Ready | Read-only, endpoints verified on staging |
| Legacy inquiry | Blocked | Blocked | No valid billable product on staging |

"Ready" means the script is complete, not that a result has been recorded. The mini-app
suite has not yet been run against the real API.

**Known issue:** the CI pipeline has never run, and this repository is hosted on GitHub while
the pipeline is written for GitLab. See [CI/CD](#cicd).

## Safety rules

| Test | Effect | Guard |
|---|---|---|
| Ops, products, transactions, legacy history/status | Read-only | None |
| Inquiry (mini-app) | Read-only, but calls Product and Order internally | None — keep the load moderate |
| Inquiry (legacy) | Read-only, but reaches the supplier | None — coordinate first |
| Checkout | **Creates a transaction and a payment instrument at the Payment Gateway** | `CHECKOUT_CONFIRM=yes` |
| Legacy `request-*` and `capacity-by-variant` | **Creates transactions, uses test balance, reaches suppliers** | `STRESS_CONFIRM=yes` |

- Pass the confirmation variables on the command line. Never store them in an `.env.*` file.
- Tell the Payment Gateway team before **any** checkout test, including smoke.
- Before legacy write tests, confirm with Backend the supplier routing, the allowed TPS and the test window.
- Always run the smoke test before a load test.
- The Admin API (`/api/v1/admin/mini-app`) must never be load tested, so it is not implemented here.
- Never commit secrets. `.env` and `.env.*` are git-ignored, except `.env.example`.

## Quick start

Requirements:

- k6 (previously verified with v2.3.0)
- Bash and `curl`. On Windows, run the scripts from Git Bash.
- Pritunl VPN for staging (see [Network access](#network-access))

Try the framework against Grafana's public demo API. No VPN or credentials are needed:

```bash
cp .env.example .env.demo
scripts/run-k6.sh demo tests/demo-smoke.test.js
```

General usage:

```bash
scripts/run-k6.sh <env-name> <test-file> [extra k6 args...]
```

k6 does not read `.env` files by itself. The script loads `.env.<env-name>`, runs the test and
writes a summary to `reports/<env>-<test>-<timestamp>.summary.json` (git-ignored).

Add `DEBUG=1` to log responses. The output can contain customer data, so do not share it.

## Project structure

```text
config/        Environment access (env.js), endpoints, load profiles, thresholds
lib/           HTTP client, outcome recorders, ID and query-string helpers
scenarios/     Load shapes: smoke, stress/breakpoint, spike, constant rate
services/      One function per API call, with its checks and metrics
tests/         k6 entry points: scenario + thresholds + service calls
  client/        mini-app client API
  ops/           health and metrics endpoints
data/_legacy/  Datasets for the legacy capacity test
scripts/       run-k6.sh, check-egress-ip.sh
reports/       Test summaries (git-ignored)
docs/          Project brief and roadmap
```

Legacy code lives in a `_legacy/` subfolder of `config/`, `data/`, `scripts/`, `services/` and `tests/`.

Dependency direction: `tests → scenarios / services / config → lib → config`.

Related documents:

- [docs/project-brief.md](docs/project-brief.md): goals, engineering rules and roadmap
- [new-instructions.md](new-instructions.md): functional test cases for the v2 inquiry, history and
  status endpoints. This is a specification; its negative cases are not automated here.

## Configuration

Use a separate file for each API, because `BASE_URL` follows a different convention in each one:

| File | `BASE_URL` |
|---|---|
| `.env.staging` (mini-app) | Bare domain, without `/api/...` |
| `.env.staging-legacy` (v2) | Domain **including** `/order`, without `/api/...` |

```bash
cp .env.example .env.staging
cp .env.example .env.staging-legacy
```

The template ships with demo values active. Replace them, and uncomment the variables you need.
A required variable that is missing or still a `<placeholder>` stops the test immediately.

### General

| Variable | Required | Description |
|---|---|---|
| `BASE_URL` | Yes | See above |
| `REQUEST_TIMEOUT` | No | Per-request timeout, default `10s` |
| `DEBUG` | No | `1` logs responses |
| `WHITELISTED_EGRESS_IP` | No | Expected egress IP, used by `check-egress-ip.sh` |
| `IP_ECHO_URL` | No | IP echo service, default `https://api.ipify.org` |

### Mini-app

| Variable | Required for | Description |
|---|---|---|
| `MERCHANT_CODE` | All client tests | Merchant segment of the path |
| `CLIENT_AUTH_TOKEN` | All client tests | JWT; pass it inline, see [Authentication](#authentication) |
| `SAMPLE_PRODUCT_CODE` | Optional | Enables the product detail check in `read-smoke` |
| `INQUIRY_PAYLOAD_JSON` | Inquiry | Request body as single-line JSON |
| `CHECKOUT_PAYLOAD_JSON` | Checkout | Request body as single-line JSON |

Wrap JSON values in single quotes in the `.env` file. Take the fields from the API spec; do not guess them.

### Legacy v2

| Variable | Required for | Description |
|---|---|---|
| `API_KEY_HEADER`, `API_KEY` | All legacy tests | API key header name and value |
| `CUSTOMER_NUMBER` | `request-*` | Test customer number |
| `PRODUCT_CODE` **or** `PRODUCT_ID` | `request-*` | Exactly one; a product that needs no inquiry |
| `REFERENCE_PREFIX` | Optional | Prefix of `reference_id`, default `TEsTAZ` |
| `IDEMPOTENCY_HEADER` | Optional | Header name; sends a random UUID when set |
| `STATUS_REFERENCE_ID` | `status-*` | An existing `reference_id`, e.g. from a history row |
| `HISTORY_PAGE`, `HISTORY_LIMIT`, `HISTORY_STATUS`, `HISTORY_TRANSACTION_ID` | Optional | History filters |
| `INQUIRY_PRODUCT_CODE` or `INQUIRY_PRODUCT_ID` | `inquiry-*` | A billable product |
| `INQUIRY_CUSTOMER_NUMBER` | Optional | Defaults to `CUSTOMER_NUMBER` |
| `CAPACITY_*` | `capacity-by-variant` | Rate and duration per variant, plus p95 and error limits |

## Load shapes and thresholds

| Shape | Question it answers | Variables |
|---|---|---|
| Smoke | Do access, data and the script work? | None (1 VU, 3 iterations) |
| Stress | How does the API behave at each load level? | `STRESS_RATES`, `STRESS_RAMP_DURATION`, `STRESS_HOLD_DURATION` |
| Spike | Does it survive a sudden jump and recover? | `SPIKE_BASE_RATE`, `SPIKE_PEAK_RATE`, `SPIKE_{BASE,RAMP,PEAK,RECOVERY}_DURATION` |
| Breakpoint | At what rate does it break? | `BREAKPOINT_MAX_RATE`, `BREAKPOINT_DURATION`, `BREAKPOINT_P95_MS`, `BREAKPOINT_MAX_NOT_ACCEPTED_RATE` |
| Duplicate | What happens with concurrent identical requests? | `IDEMPOTENCY_RATE`, `IDEMPOTENCY_DURATION`, `IDEMPOTENCY_PARALLEL` (≥ 2) |

Every shape except smoke also needs `STRESS_PRE_ALLOCATED_VUS` and `STRESS_MAX_VUS`. There are no
defaults: agree on the numbers with the QA Lead and Backend. Example values are in
[.env.example](.env.example). Rates are iterations per second, so a duplicate test sends
`IDEMPOTENCY_RATE × IDEMPOTENCY_PARALLEL` requests per second.

Thresholds are defined in [config/thresholds.js](config/thresholds.js):

- **Smoke:** all checks pass, p95 < 1 s, failed requests < 1%. These are practice values, not an agreed SLA.
- **Stress and spike:** guard rails only. The test aborts when more than 50% of requests are server
  errors, or more than 50% are client/data errors.
- **Breakpoint:** also aborts at the p95 or not-accepted limit. Exit code 99 is the expected finding
  here, not a script failure.

If `dropped_iterations` appears in the results, raise `STRESS_MAX_VUS`: the load generator could not
keep up, so the target rate was not reached.

## Mini-app client API

### Authentication

The JWT comes from the merchant simulator. It **expires after 300 seconds** and is valid for
**one test case only**. Get a new token before every run and pass it inline:

```bash
CLIENT_AUTH_TOKEN="<fresh JWT>" scripts/run-k6.sh staging tests/client/read-smoke.test.js
```

- Do not put the token in `.env.staging`. A value in the file overrides the inline one.
- The whole run must finish within 300 seconds. The example breakpoint profile
  (`BREAKPOINT_DURATION=5m`) already uses all of it, so shorten it for this API.

### Available tests

| Endpoint | Tests in `tests/client/` |
|---|---|
| `GET /products`, `GET /transactions` | `read-smoke` |
| `GET /products/{product_code}` | `read-smoke`, only when `SAMPLE_PRODUCT_CODE` is set |
| `GET /products` | `products-stress`, `products-spike`, `products-breakpoint` |
| `GET /transactions` | `transactions-stress`, `transactions-spike`, `transactions-breakpoint` |
| `POST /inquiry` | `inquiry-smoke`, `inquiry-stress`, `inquiry-spike`, `inquiry-breakpoint` |
| `POST /checkout` | `checkout-smoke`, `checkout-duplicate` |

```bash
# Ops endpoints: only BASE_URL is needed
scripts/run-k6.sh staging tests/ops/ops-smoke.test.js

# Inquiry
CLIENT_AUTH_TOKEN="<fresh JWT>" scripts/run-k6.sh staging tests/client/inquiry-smoke.test.js

# Checkout: 3 real checkouts, after telling the Payment Gateway team
CHECKOUT_CONFIRM=yes CLIENT_AUTH_TOKEN="<fresh JWT>" \
  scripts/run-k6.sh staging tests/client/checkout-smoke.test.js
```

### Reading the results

The response format is not documented yet, so results are classified by **HTTP status** only.
Each domain (`products`, `transactions`, `inquiry`, `checkout`) has four metrics:
`<domain>_outcomes`, `<domain>_server_error`, `<domain>_client_error` and `<domain>_not_success`.

Every checkout sends a new `Idempotency-Key`. `checkout-duplicate` sends identical requests with the
same key, but it **does not prove idempotency yet**: the response field that identifies the
transaction is unknown.

## Legacy PPOB v2 API

Replaced by the mini-app API, and kept so that staging results stay reproducible.

To fill in `.env.staging-legacy` interactively, run `scripts/_legacy/setup-env.sh staging-legacy`
(the file must already exist).

### Create transaction: `POST /api/v2/transaction/request`

All of these tests create real staging transactions and need `STRESS_CONFIRM=yes`, **including smoke**:

```bash
STRESS_CONFIRM=yes scripts/run-k6.sh staging-legacy tests/_legacy/transaction/request-smoke.test.js
```

| Test | Purpose |
|---|---|
| `request-smoke` | 3 transactions; run this first |
| `request-stress`, `request-spike`, `request-breakpoint` | See [Load shapes](#load-shapes-and-thresholds) |
| `request-idempotency` | Fails if one `reference_id` produces more than one `transaction_id` |
| `capacity-by-variant` | Steady throughput of three request variants at once |

`capacity-by-variant` reads its data from these files. Replace the placeholders before running:

| Variant | File in `data/_legacy/` |
|---|---|
| `by_product_code` | `transaction-by-product-code.json` |
| `by_product_id` | `transaction-by-product-id.json` |
| `settle_inquiry` | `transaction-settle-inquiry.json` (`inquiry_no` expires; refresh it before each run) |

The test only **warns** about placeholder data and still sends the requests. It has no abort guard rails.

### Read endpoints

These do not need `STRESS_CONFIRM`. Each one has `-smoke`, `-stress`, `-spike` and `-breakpoint` tests.

| Tests | Endpoint | State |
|---|---|---|
| `history-*` | `GET /api/v2/transaction/history` | Works |
| `status-*` | `GET /api/v2/transaction/status` | Works; needs `STATUS_REFERENCE_ID` |
| `inquiry-*` | `POST /api/v2/transaction/inquiry` | Blocked: `product_id` 255 returns 5003, `PLN-PASCA` returns 1001 |

```bash
scripts/run-k6.sh staging-legacy tests/_legacy/transaction/history-smoke.test.js
```

### Reading the results

Results are classified by the **`code` field in the response body**, not by HTTP status.

| `code` | Outcome in `request-*` tests |
|---|---|
| 200 | `success` |
| 429 | `rate_limited` |
| 503, 5004 | `system_error` |
| 3003 | `duplicate` |
| 1001, 2003, 2013, 2015, 5002 | `data_error` |
| Other | `unknown` |

| Tests | Metrics |
|---|---|
| `request-*` | `order_outcomes`, `order_not_accepted`, `order_server_error`, `order_data_error`, `idempotency_violations` |
| `capacity-by-variant` | `order_response_code_breakdown`, `order_not_accepted` |
| Read endpoints | `<domain>_code_breakdown`, `<domain>_server_error`, `<domain>_client_error`, `<domain>_not_success` |

- All known codes are listed in [config/_legacy/response-codes.js](config/_legacy/response-codes.js).
- `PENDING` means the transaction was accepted, not completed. The final status is not checked.
- A high `order_not_accepted` is normal in `request-idempotency`, because duplicates are rejected.

## Network access

Staging only accepts whitelisted IPs. Connect Pritunl with the correct profile, set
`WHITELISTED_EGRESS_IP`, then check:

```bash
scripts/check-egress-ip.sh staging
```

The script exits with an error on a mismatch. If `WHITELISTED_EGRESS_IP` is empty, it only prints the
current IP and passes. It sends one request to the service in `IP_ECHO_URL`.

## CI/CD

[.gitlab-ci.yml](.gitlab-ci.yml) defines a GitLab pipeline:

| Stage | Jobs | Trigger |
|---|---|---|
| `validate` | `validate:egress-ip` | Automatic |
| `smoke` | `smoke:ops` | Automatic |
| `smoke` | `smoke:client-read` | Manual |
| `performance` | Mini-app load tests, `checkout:smoke`, `checkout:duplicate` | Manual |

It needs a **self-hosted GitLab runner** with a shell executor, k6, and an active Pritunl connection.
Shared runners do not have the whitelisted IP. The pipeline checks the connection but does not create it.
Legacy tests and `inquiry-smoke` are not in the pipeline.

Before the first run:

1. Make the repository available in GitLab, and register the runner.
2. Set `RUNNER_TAG` at the top of the file to the tag of the runner connected to Pritunl.
3. Add the CI/CD variables `BASE_URL`, `MERCHANT_CODE`, `WHITELISTED_EGRESS_IP`, `INQUIRY_PAYLOAD_JSON`,
   `CHECKOUT_PAYLOAD_JSON`, and optionally `SAMPLE_PRODUCT_CODE`.
4. Add the load profile variables too (`STRESS_*`, `SPIKE_*`, `BREAKPOINT_*`, `IDEMPOTENCY_*`). The
   pipeline does not set them.

`CLIENT_AUTH_TOKEN` and `CHECKOUT_CONFIRM` are entered in the "Run pipeline" form. Because a token
works for one test case and lasts 300 seconds, start a new pipeline for each client test.
Summaries are kept as artifacts for 30 days.

## Adding an endpoint

1. Register the path and `name` tag in `config/client-endpoints.js` or `config/ops-endpoints.js`.
   Take them from the API spec.
2. Add a function in `services/client/` or `services/ops/` that makes the call and checks only
   documented response fields.
3. If it writes data, call `requireConfirmation()` at the top of the service module.
4. Add tests in `tests/client/` or `tests/ops/`, reusing `scenarios/` and the profiles in `config/`.
5. Validate the script without sending requests: `k6 inspect <test-file>`, with the required
   variables exported. This does not catch everything, so follow it with a smoke test.

k6 is not Node.js: npm packages and Node APIs are not available in test code.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `Env file not found` | Run `cp .env.example .env.<name>` |
| `Environment variable ... wajib diisi` | A required variable is missing; add it to the `.env` file |
| `Environment variable ... masih placeholder` | Replace the `<...>` value |
| `Test ini membuat data nyata...` | The test writes data; read [Safety rules](#safety-rules), then pass the confirmation |
| Timeout or connection refused on staging | Pritunl is off or the IP is not whitelisted; run `check-egress-ip.sh` |
| `MISMATCH` from `check-egress-ip.sh` | Wrong Pritunl profile; in CI, fix it on the runner host |
| HTTP 401 on the mini-app API | The token expired or was already used; get a new one |
| Code `2003` on the legacy API | Check `API_KEY_HEADER` and `API_KEY` |
| Exit code 99 | A threshold was crossed; expected for breakpoint tests |

## Not implemented yet

- Business-level checks for mini-app responses, and a real idempotency check for checkout
- Token refresh during a run, and `POST /session` (authcode mode)
- A test for `GET /transactions/{transaction_id}` (the service function exists)
- Baseline, load and soak scenarios
- Multi-merchant tests and supplier callbacks
- Docker, Grafana output and a report template
