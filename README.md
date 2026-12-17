# K6 Performance Testing Framework — PPOB Aggregator

Performance testing framework (Grafana k6) for the PPOB Aggregator re-engineering project.

> Status (2026-12-09): the API was revamped to a **mini-app client API**
> (`/api/v1/mini-app/<merchant_code>/...`, Bearer JWT auth). Full load-test matrix (smoke,
> stress, spike, breakpoint) is wired for products/transactions/inquiry; smoke + duplicate
> test for checkout (no stress/spike/breakpoint there — see "Checkout" below). Everything is
> validated with `k6 inspect` only (no network calls yet — **not yet run against the real
> API**; waiting on `BASE_URL` + a live `CLIENT_AUTH_TOKEN`, and on `INQUIRY_PAYLOAD_JSON` /
> `CHECKOUT_PAYLOAD_JSON` for the two write/moderate-load endpoints, whose body fields are
> not in the spec given to this project).
> The retired PPOB v2 suite (`/api/v2/transaction/request`) still works as-is under
> `_legacy/`. See [docs/project-brief.md](docs/project-brief.md) for the full brief and roadmap.

## Structure

```text
config/        env.js (generic), client.js + client-endpoints.js + ops-endpoints.js
               (mini-app), thresholds.js, load profiles (stress/spike/breakpoint/idempotency)
lib/           http-client.js (base URL, auth header, timeout, `name` tag), query.js, ids.js
scenarios/     load shapes (smoke, stress, spike, constant-rate) — shape of load, no business logic
services/      one function = one API call + functional checks
  client/      mini-app client API (products, inquiry, checkout, transactions)
  ops/         health/metrics (no auth)
  _legacy/     retired PPOB v2 (transaction.service.js)
tests/         k6 entry points: scenario + thresholds + flow
  client/, ops/   mini-app tests
  _legacy/        retired PPOB v2 tests
scripts/       run-k6.sh (load .env.<name> and run), check-egress-ip.sh, _legacy/setup-env.sh
reports/       generated output (git-ignored)
docs/          project brief
.gitlab-ci.yml CI/CD pipeline (requires a self-hosted runner — see "CI/CD" below)
```

Dependency direction: `tests → scenarios / config / services → lib → config`.
`config/ops-endpoints.js` never imports `config/client.js`, so ops-only runs don't need
`MERCHANT_CODE` / `CLIENT_AUTH_TOKEN`.

## Requirements

- k6 (verified: v2.3.0). Docker is installed but not used yet.

## Configuration

k6 does not read `.env` files. `scripts/run-k6.sh` loads `.env.<name>` into the environment.

```bash
cp .env.example .env.demo            # demo values are already in .env.example
cp .env.example .env.staging         # mini-app client API: fill BASE_URL (bare domain),
                                      # MERCHANT_CODE, CLIENT_AUTH_TOKEN
cp .env.example .env.staging-legacy  # legacy PPOB v2: fill BASE_URL (with /order), API_KEY_*
```

| Variable | Required | Description |
|---|---|---|
| `BASE_URL` | yes | Base URL. **Mini-app**: bare domain, no `/api/...`. **Legacy**: includes `/order`. Use separate `.env.*` files per domain. |
| `REQUEST_TIMEOUT` | no | Per-request timeout, default `10s` |
| `DEBUG` | no | `1` logs response bodies — do not use with real secrets/PII |
| `WHITELISTED_EGRESS_IP` | no | Placeholder for the whitelisted IP; used by `check-egress-ip.sh` |

Mini-app client API:

| Variable | Required | Description |
|---|---|---|
| `MERCHANT_CODE` | client tests | Merchant segment in the path, e.g. `murid_wukong_demo` |
| `CLIENT_AUTH_TOKEN` | client tests | `Bearer` JWT from the merchant simulator; expires in 300s, paste a fresh one before each run |
| `SAMPLE_PRODUCT_CODE` | no | Known staging product code; enables the `GET /products/{code}` smoke check |
| `CHECKOUT_CONFIRM` | checkout | Must be `yes`, passed on the command line (not stored in the env file) |

Legacy PPOB v2 (see `_legacy/`):

| Variable | Required | Description |
|---|---|---|
| `API_KEY_HEADER` | no | Header name for the API key |
| `API_KEY` | no | API key value (never commit; `.env.*` is git-ignored) |
| `CUSTOMER_NUMBER`, `PRODUCT_CODE` | legacy transaction tests | Test customer and a staging product that needs no inquiry |
| `REFERENCE_PREFIX` | no | `reference_id` = prefix + random UUID, default `TEsTAZ` |
| `IDEMPOTENCY_HEADER` | no | Header name; sent with a random UUID only if set |
| `STRESS_CONFIRM` | legacy stress test | Must be `yes`, passed on the command line (not stored in the env file) |

Shared load profiles (legacy today; reusable by any future write-endpoint test, e.g. checkout):

| Variable | Required | Description |
|---|---|---|
| `STRESS_PRE_ALLOCATED_VUS`, `STRESS_MAX_VUS` | all stress-shaped tests | VU pool of the load generator |
| `STRESS_RATES`, `STRESS_RAMP_DURATION`, `STRESS_HOLD_DURATION` | step-up | Load profile; no defaults on purpose |
| `SPIKE_*` (6 variables) | spike | Base/peak rate and durations (see `.env.example`) |
| `BREAKPOINT_*` (4 variables) | breakpoint | Max rate, ramp duration, abort limits |
| `IDEMPOTENCY_*` (3 variables) | idempotency | Rate, duration, parallel duplicates |

## Run

```bash
scripts/run-k6.sh demo tests/demo-smoke.test.js
```

A JSON summary is written to `reports/<env>-<test>-<timestamp>.summary.json`.

## Mini-app client API (current)

Prefix `/api/v1/mini-app/<merchant_code>/...`. `BASE_URL` here must be the **bare domain**,
no `/api/...` — the prefix lives in `config/client-endpoints.js`, built from `MERCHANT_CODE`.
This is the opposite convention from the legacy section below (its `BASE_URL` includes
`/order`); keep legacy and mini-app in **separate `.env.*` files** (e.g. `.env.staging` for
mini-app, `.env.staging-legacy` for legacy), since one file can only set `BASE_URL` once.

Admin API (`/api/v1/admin/mini-app`) is **not implemented here on purpose**: per spec it is
QA-functional only and must never be load tested.

### Auth: the 300-second, single-use JWT

`Authorization: Bearer <JWT>` comes from the merchant simulator, expires in 300s, **and one
token is good for one test case only** — confirmed by the project owner (2026-12-09). It is
not reused across test cases, so:

- **Never write a real `CLIENT_AUTH_TOKEN` value into any `.env.*` file.** It would sit
  there looking usable but actually being stale/already-used the moment you run a second
  test case. `.env.example` leaves it unset on purpose.
- Mint a fresh token, then pass it **inline, for that one run only**:
  ```bash
  CLIENT_AUTH_TOKEN="<fresh JWT>" scripts/run-k6.sh staging tests/client/read-smoke.test.js
  ```
  (This works because `scripts/run-k6.sh` sources `.env.staging` with `set -a`, which does
  not touch a variable the file never mentions — your inline value survives.)
- Repeat — mint again — before every other test case. Running `products-stress` right after
  `read-smoke` needs its own fresh token, not the one `read-smoke` used.
- Any single run — including one scenario's full ramp + hold — must still finish inside the
  300s window regardless; a stress/spike/breakpoint profile whose total duration approaches
  or exceeds that is not safely runnable against the mini-app client API yet. Revisit this
  once there is a way to mint a token mid-run (e.g. a simulator endpoint k6 could call) —
  see `config/client.js` for where that would plug in.
- In CI (see "CI/CD" below), this is why `CLIENT_AUTH_TOKEN` is a `description:`-prompted
  value on the "Run pipeline" form, not a stored project variable — same rule, same reason.

### Ops endpoints (no auth)

```bash
scripts/run-k6.sh demo tests/ops/ops-smoke.test.js   # needs only BASE_URL
```

Covers `GET /api/health/liveness`, `/api/health/readiness`, `GET /api/metrics`. Response
body shape isn't documented, so checks are HTTP-status-only for now.

### Read-only client endpoints: products, transactions

Needs `BASE_URL`, `MERCHANT_CODE`, `CLIENT_AUTH_TOKEN` (see above). Per spec both `GET
/products` and `GET /transactions` are "aman untuk load test" — full load matrix is wired:

```bash
# Smoke first. GET /products/{product_code} only runs when SAMPLE_PRODUCT_CODE is set
# (no documented way to pick a valid code from the list response without guessing its shape).
scripts/run-k6.sh staging tests/client/read-smoke.test.js

# Stress / spike / breakpoint, per endpoint (so metrics/thresholds isolate per endpoint;
# see the `name` tag note under "Adding another endpoint").
scripts/run-k6.sh staging tests/client/products-stress.test.js
scripts/run-k6.sh staging tests/client/products-spike.test.js
scripts/run-k6.sh staging tests/client/products-breakpoint.test.js
scripts/run-k6.sh staging tests/client/transactions-stress.test.js
scripts/run-k6.sh staging tests/client/transactions-spike.test.js
scripts/run-k6.sh staging tests/client/transactions-breakpoint.test.js
```

No `*_CONFIRM` guard on any of these: they don't write data. Outcomes are classified
generically by HTTP status (`lib/outcome.js`) into `<domain>_server_error`,
`<domain>_client_error`, `<domain>_not_success` (`domain` = `products` or `transactions`) —
not by a documented business code, since none is documented yet. Checks are HTTP-status +
"body is JSON" only. Guard rails (stress/spike): abort when >50% server errors or >50%
client errors (4xx/429) — same intent as the legacy guard rails, just status-based instead
of body.code-based. Breakpoint additionally aborts on p95 latency or not-accepted rate.

### Inquiry: moderate-load, read-only

`POST /inquiry` body fields are **not documented** in the spec given to this project, so
nothing here guesses them. Fill `INQUIRY_PAYLOAD_JSON` (one line of real JSON, from the
spec) before running any of these — they fail fast with a clear message otherwise:

```bash
scripts/run-k6.sh staging tests/client/inquiry-smoke.test.js
scripts/run-k6.sh staging tests/client/inquiry-stress.test.js       # capacity of this path
scripts/run-k6.sh staging tests/client/inquiry-spike.test.js
scripts/run-k6.sh staging tests/client/inquiry-breakpoint.test.js
```

No confirmation guard (it doesn't write data), but it does call Product and Order
internally per spec — mind the shared load on those when running inquiry stress/spike
alongside a products/transactions/checkout test.

### Checkout: writes real data — small volume only

`POST /checkout` **creates a real transaction and payment instrument at the Payment
Gateway**. Per spec: small volume only, and **tell the PG team before testing, even a smoke
test**. For that reason there is deliberately **no stress/spike/breakpoint test** for
checkout — only:

```bash
# Fill CHECKOUT_PAYLOAD_JSON first (same rule as inquiry: real JSON from the spec, not guessed).
CHECKOUT_CONFIRM=yes scripts/run-k6.sh staging tests/client/checkout-smoke.test.js       # 3 checkouts
CHECKOUT_CONFIRM=yes scripts/run-k6.sh staging tests/client/checkout-duplicate.test.js   # N identical in parallel
```

`checkout-duplicate` sends `IDEMPOTENCY_PARALLEL` identical requests (same payload + same
`Idempotency-Key`) at once — but it is **not yet a proven idempotency guarantee**: the
response field that would name the created transaction isn't documented, so it only records
HTTP-level outcomes (see the comment on
`services/client/checkout.service.js#postCheckoutConcurrently`). Run with `DEBUG=1`, find
that field from the logged bodies, then tighten the check the way
`services/_legacy/transaction.service.js#createOrderConcurrently` does for v2.

Every checkout call sends a fresh `Idempotency-Key` header automatically (mandatory per
spec, not configurable — unlike the legacy suite's optional idempotency header).
`CHECKOUT_CONFIRM=yes` is required on the command line (never in `.env.*`), checked the
moment the service module loads — same guard pattern as the legacy suite's `STRESS_CONFIRM`.

Want stress/spike on checkout later (once the PG team has signed off on volume)? Reuse the
same shared profiles (`config/stress-profile.js` etc.) and
`buildHttpGuardRailThresholds(metricNames)` from `services/client/checkout.service.js` —
same recipe as the products/transactions tests above, just ask and it's a small addition.

## LEGACY: PPOB v2 transaction API (retired)

Kept under `_legacy/` so existing staging history stays reproducible; not actively
developed. The mini-app client API above replaces it.

### Transaction: create transaction (v2)

**Before running against staging:** orders reach the suppliers' staging products and the database is
shared with the existing system. Confirm with Backend where the orders of your merchant are routed,
the allowed TPS, and the test window.

Needs an API key header (`API_KEY_HEADER`/`API_KEY`) **and** IP whitelist — connect Pritunl
manually before running; see "IP whitelist check (staging)" below. (The spec we were given
first said "no auth, IP whitelist only" — verified via curl that this is wrong: without the
key it's HTTP 401 `code: 2003 "invalid api key"`.)

Fill `.env.staging-legacy` by hand: `BASE_URL` (**including** the `/order` prefix, e.g.
`https://stg-ppob.isipas.id/order` — the documented path `/api/v2/transaction/request` is
appended automatically by `config/_legacy/endpoints.js`), `API_KEY_HEADER`, `API_KEY`,
`CUSTOMER_NUMBER`, `PRODUCT_CODE`. All tests create **real staging transactions**. Instead of
editing the file you can run `scripts/_legacy/setup-env.sh staging-legacy`, which asks for each value.

```bash
# 1. Smoke: 3 orders, minimal load. Always run this first. DEBUG=1 prints the responses.
DEBUG=1 scripts/run-k6.sh staging-legacy tests/_legacy/transaction/request-smoke.test.js

# 2. Stress tests. All need explicit confirmation (STRESS_CONFIRM=yes).
STRESS_CONFIRM=yes scripts/run-k6.sh staging-legacy tests/_legacy/transaction/request-stress.test.js       # step-up
STRESS_CONFIRM=yes scripts/run-k6.sh staging-legacy tests/_legacy/transaction/request-spike.test.js        # spike + recovery
STRESS_CONFIRM=yes scripts/run-k6.sh staging-legacy tests/_legacy/transaction/request-breakpoint.test.js   # find the limit
STRESS_CONFIRM=yes scripts/run-k6.sh staging-legacy tests/_legacy/transaction/request-idempotency.test.js  # concurrent duplicates
```

| Test | Question it answers | Load shape | Fails / aborts when |
|---|---|---|---|
| step-up (`request-stress`) | How does the API behave at each load level? | `STRESS_RATES` steps, ramp + hold | guard rails |
| spike (`request-spike`) | Does it survive a sudden jump and recover? | base → peak → base → recovery | guard rails |
| breakpoint (`request-breakpoint`) | At what rate does it break? | one ramp 0 → `BREAKPOINT_MAX_RATE` | p95 > `BREAKPOINT_P95_MS` or not-accepted rate > `BREAKPOINT_MAX_NOT_ACCEPTED_RATE`. Exit code 99 is the expected finding. |
| duplicate (`request-idempotency`) | At most one transaction per `reference_id` under concurrent duplicates? | `IDEMPOTENCY_RATE` iterations/s × `IDEMPOTENCY_PARALLEL` identical requests | two `transaction_id`s for one `reference_id` (`idempotency_violations` > 0) |

**Guard rails** (all stress tests): abort when >50% of requests are server errors / no response, or
>50% are data errors (invalid API key, inactive user, closed product, invalid customer number, expired inquiry).

### Capacity test: 3 request variants at once (`capacity-by-variant.test.js`)

A separate, additional test — pure throughput measurement, not a negative/business-rule test.
All 3 scenarios are designed to succeed (`code: 200`, `data.status` `PENDING`/`SUCCESS`); it
measures how much steady load the endpoint sustains, not where it breaks.

| Scenario | Request body | Data file |
|---|---|---|
| `by_product_code` | `customer_number?, product_code, reference_id` | `data/_legacy/transaction-by-product-code.json` |
| `by_product_id` | `customer_number?, product_id, reference_id` (legacy; never with `product_code`) | `data/_legacy/transaction-by-product-id.json` |
| `settle_inquiry` | `customer_number?, inquiry_no, product_code, reference_id` | `data/_legacy/transaction-settle-inquiry.json` |

All 3 run concurrently, each at its own constant arrival rate. Test data is never hardcoded —
each scenario reads its rows from the JSON file above via `SharedArray`; edit those files
(not the test) to point at real staging values. `reference_id` is generated per iteration from
`timestamp-__VU-__ITER`, so it never collides.

```bash
# Edit data/_legacy/transaction-*.json first (real product_code / product_id / inquiry_no).
# inquiry_no usually expires fast — refresh transaction-settle-inquiry.json before each run.
STRESS_CONFIRM=yes scripts/run-k6.sh staging-legacy tests/_legacy/transaction/capacity-by-variant.test.js
```

`setup()` warns (but does not block) about dummy data likely to turn this into a business-error
run instead of a capacity run: a variant's required field still a placeholder, `product_id` and
`product_code` both set on one row, or a duplicate `inquiry_no` across rows.

Env vars (`config/_legacy/capacity-profile.js`): `CAPACITY_BY_PRODUCT_CODE_RATE/_DURATION`,
`CAPACITY_BY_PRODUCT_ID_RATE/_DURATION`, `CAPACITY_SETTLE_INQUIRY_RATE/_DURATION` (one rate/duration
pair per scenario), plus `CAPACITY_P95_MS` and `CAPACITY_MAX_NOT_ACCEPTED_RATE` (shared across all 3).

Metrics: `order_response_code_breakdown` (Counter, tags `code` + `meaning` — every `code` seen
during the run, e.g. how many `200` vs `2001` vs `3003`), `order_not_accepted` (Rate; should stay
near 0 in a healthy capacity run). Code meanings: `config/_legacy/response-codes.js`.

### How results are classified

By `code` in the response body (HTTP status is always 200 and does not reflect the business
outcome). The single-variant suite above (`request-*.test.js`) only maps the subset it needs:

| `code` | outcome |
|---|---|
| 200 (with HTTP 2xx) | `success` |
| 429 | `rate_limited` |
| 503, 5004 (or HTTP 5xx) | `system_error` |
| 3003 | `duplicate` |
| 1001, 2003, 2013, 2015, 5002 | `data_error` |
| anything else | `unknown` |

The full 18-code catalog (positive + all documented negative cases) is centralized in
`config/_legacy/response-codes.js` and used by the capacity test above.

- Metrics: `order_outcomes` (tags `outcome`, `code`, `http_status`; visible in `--out json` / Grafana),
  `order_not_accepted`, `order_server_error`, `order_data_error`.
- In the duplicate test a high `order_not_accepted` is expected (all but one request are duplicates).
- Success with `status: PENDING` means accepted, not completed. Final status is not verified yet.
- Watch `dropped_iterations`: if present, raise `STRESS_MAX_VUS` (load generator limit, not the API).
- Not covered: supplier callbacks, multiple merchants.

### Read endpoints: history, status, inquiry (v2)

Same v2 API (same `BASE_URL`, same `x-api-key`), but read-oriented — **no `STRESS_CONFIRM`**
(none create a transaction or consume balance). Each has the full smoke/stress/spike/breakpoint
set. Classified by body `code` (success = 200); per-endpoint metrics: `<domain>_code_breakdown`
(Counter, tags `code`+`meaning`), `<domain>_server_error`, `<domain>_client_error`, `<domain>_not_success`.

| Endpoint | Path | State |
|---|---|---|
| **history** | `GET /api/v2/transaction/history` | ✅ Works (reads our DB, not the supplier). Verified 200 + real paginated rows. |
| **status** | `GET /api/v2/transaction/status?reference_id=…` | ✅ Works. Needs `STATUS_REFERENCE_ID` = a reference_id that exists on staging (grab one from a history row). |
| **inquiry** | `POST /api/v2/transaction/inquiry` | ⚠️ **Blocked**: no valid billable product on staging yet (prepaid `product_id` 255 → 5003, `PLN-PASCA` → 1001). Files exist; set `INQUIRY_PRODUCT_CODE`/`INQUIRY_PRODUCT_ID` once Backend provides one. Inquiry reaches the supplier — don't run blind at high rate. |

```bash
# history (safe, read-only). Run smoke first, then the load scenarios.
scripts/run-k6.sh staging tests/_legacy/transaction/history-smoke.test.js
scripts/run-k6.sh staging tests/_legacy/transaction/history-stress.test.js       # step-up
scripts/run-k6.sh staging tests/_legacy/transaction/history-spike.test.js        # spike + recovery
scripts/run-k6.sh staging tests/_legacy/transaction/history-breakpoint.test.js   # find the limit

# status (safe, read-only). Needs STATUS_REFERENCE_ID in .env.staging.
scripts/run-k6.sh staging tests/_legacy/transaction/status-smoke.test.js
scripts/run-k6.sh staging tests/_legacy/transaction/status-stress.test.js
# ...status-spike / status-breakpoint likewise

# inquiry (BLOCKED until a valid product; reaches the supplier — coordinate first)
scripts/run-k6.sh staging tests/_legacy/transaction/inquiry-smoke.test.js
```

### Adding another endpoint

1. Add the path and a `name` tag to `config/client-endpoints.js` (mini-app client) or
   `config/ops-endpoints.js` (no-auth operational) — from the API spec, never guessed.
2. Add a service function in `services/client/<domain>.service.js` or `services/ops/<domain>.service.js`
   (call + functional checks; only check response fields that are actually documented).
3. Add a test in `tests/client/` or `tests/ops/` that reuses a scenario from `scenarios/` and,
   for a write endpoint, a profile + guard rail from `config/`.

The `name` tag splits metrics per endpoint, so thresholds and Grafana panels can target one endpoint.

### IP whitelist check (staging)

```bash
scripts/check-egress-ip.sh staging       # local: sources .env.staging
scripts/check-egress-ip.sh --ci          # CI: variables already in the environment
```

Compares the current egress IP with `WHITELISTED_EGRESS_IP`. It sends one request to a
third-party IP echo service (`IP_ECHO_URL`, default `https://api.ipify.org`).

## CI/CD (2026-12-09 decision: self-hosted runner via Pritunl)

The mini-app staging API is IP-whitelisted, and the whitelisted IP is a **Pritunl-assigned
IP**, not a generic public IP — confirmed with the project owner, not assumed. That rules
out a GitLab **shared** runner outright: its IP isn't predictable and isn't the whitelisted
one (docs/project-brief.md §6). The only workable shape:

```
GitLab pipeline → self-hosted runner (Pritunl connected, correct profile) → k6 → [tunnel] → staging API
```

**What this repo's `.gitlab-ci.yml` does, and does not, do:**
- It does **not** manage the Pritunl connection. That's a precondition of the runner
  machine itself (who administers that machine connects it, e.g. as an always-on service) —
  this pipeline only **checks** it, via a `validate:egress-ip` job that must pass before
  anything else runs.
- It assumes a **shell executor** (k6 + Pritunl both already present on the runner host),
  not Docker — macOS Docker Desktop doesn't inherit host VPN routes, and even on Linux a
  Docker executor would need `network_mode: host` and still needs verifying it can see the
  tunnel. Shell executor sidesteps that uncertainty entirely. If you'd rather use Docker
  (e.g. the official `grafana/k6` image), that's possible but **not set up here** — ask and
  it's a small change, once someone confirms the container-networking side works on your
  runner's OS.
- Stages: `validate` (egress IP gate) → `smoke` (`smoke:ops` runs automatically — read-only,
  no auth, safe; `smoke:client-read` is manual) → `performance` (every stress/spike/
  breakpoint job, plus `checkout:smoke`/`checkout:duplicate`, all **manual** — per
  docs/project-brief.md §9, heavy load must never run automatically on a commit).

**Before the first run, fill in:**
1. `RUNNER_TAG` / the `tags:` in `.gitlab-ci.yml` — currently the placeholder
   `self-hosted-pritunl`. Replace with the real tag of the runner connected to Pritunl.
2. Project **Settings → CI/CD → Variables** (mark protected): `BASE_URL`, `MERCHANT_CODE`,
   `WHITELISTED_EGRESS_IP`, `SAMPLE_PRODUCT_CODE` (optional), `INQUIRY_PAYLOAD_JSON`,
   `CHECKOUT_PAYLOAD_JSON` — same meaning as in `.env.example`, just stored in GitLab
   instead of a local file.
3. `CLIENT_AUTH_TOKEN` and `CHECKOUT_CONFIRM` are **deliberately not** stored variables —
   the JWT expires in 300s, so both are declared with `description:` in `.gitlab-ci.yml`,
   which makes GitLab prompt for them on the "Run pipeline" page. Mint a fresh token and
   paste it there right before running; type `yes` for `CHECKOUT_CONFIRM` only after telling
   the PG team, for the `checkout:*` jobs specifically.

**Not verified yet** (no access to a real GitLab instance from here): the YAML's syntax and
anchor/merge resolution were checked locally with a YAML parser, and the logic mirrors what
`scripts/run-k6.sh ci:<label>` / `scripts/check-egress-ip.sh --ci` already do when run by
hand — but the pipeline itself has never actually run. Watch the first real run closely,
especially whether your GitLab version prompts for job-`description` variables the way
expected (that behavior needs your actual GitLab version to confirm).

**Also note:** this project isn't a git repository yet (no `.git/`, no remote). Pushing it
to your internal GitLab and registering the runner are infrastructure steps for you to do —
not something to run from here without asking first.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `Environment variable BASE_URL wajib diisi` | Run through `scripts/run-k6.sh`, or export the variables yourself |
| `Env file not found` | `cp .env.example .env.<name>` |
| Timeouts / connection refused on staging | Egress IP not whitelisted or VPN off; run `check-egress-ip.sh` |
| `MISMATCH` from `check-egress-ip.sh` in CI | Runner's Pritunl tunnel isn't connected, or connected to the wrong profile — fix on the runner host, not in this repo |
| CI job stuck on "Run pipeline" page, nothing happens | A `description:`-only variable (`CLIENT_AUTH_TOKEN`, `CHECKOUT_CONFIRM`) is blank — GitLab lets the pipeline start, but the k6 script fails fast with a clear error; fill it in and re-run |

## Not implemented yet

- `POST /inquiry`, `POST /checkout` actually run against a real response: the test scripts
  exist and `k6 inspect`-validate, but need `INQUIRY_PAYLOAD_JSON` / `CHECKOUT_PAYLOAD_JSON`
  filled from the real spec (not in the docs given to this project yet) before a first run.
- Stress/spike/breakpoint for checkout: deliberately not built — see "Checkout" above.
- A real idempotency assertion for `checkout-duplicate` (needs the transaction-id field name
  from a confirmed response shape — currently HTTP-status-only).
- Field-level / business-code checks on products, transactions, inquiry, checkout responses
  (all HTTP-status + "is JSON" only so far — no documented response shape to check against).
- JWT refresh mid-run (token is pasted by hand, valid 300s — see "Auth: the 300-second JWT" above).
- `POST /session` (authcode mode) — out of scope while this project runs in JWT mode.
- Field-level business checks on client API responses (only HTTP-status + "is JSON" so far).
- Multi-merchant data-driven tests, baseline/load/soak scenarios, Docker, GitLab CI/CD,
  Grafana output, report template.
