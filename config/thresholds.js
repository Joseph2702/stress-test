// config/thresholds.js
// Semua threshold dipusatkan di sini.
// PENTING: angka di bawah hanya untuk latihan. Target resmi ditentukan dari
// baseline dan kesepakatan dengan Backend/QA Lead (Phase 6), bukan ditebak.

export const smokeThresholds = {
  // Persentase request gagal (default k6: status di luar 200-399 dianggap gagal)
  http_req_failed: ['rate<0.01'],
  // 95% request harus selesai di bawah 1 detik
  http_req_duration: ['p(95)<1000'],
  // Smoke test: semua check harus lolos
  checks: ['rate==1'],
};

// Stress test: the goal is to find the breaking point, so there are NO latency/SLA
// thresholds here (those come from the agreed baseline). The only rules are guard rails
// that stop pointless load (it also reaches the supplier's staging environment):
//   - abort if the system is effectively down (>50% server errors / no response)
//   - abort if the test setup is wrong (>50% data errors: API key, product, customer)
export const stressThresholds = {
  order_server_error: [{ threshold: 'rate<0.5', abortOnFail: true, delayAbortEval: '30s' }],
  order_data_error: [{ threshold: 'rate<0.5', abortOnFail: true, delayAbortEval: '10s' }],
};

// Breakpoint: abort at the first limit crossed. The abort point IS the result:
// read the arrival rate at that moment from the output.
// Note: http_req_duration is cumulative over the whole run, so p95 reacts with some lag.
export function buildBreakpointThresholds({ p95Ms, maxNotAcceptedRate }) {
  return {
    ...stressThresholds,
    http_req_duration: [{ threshold: `p(95)<${p95Ms}`, abortOnFail: true, delayAbortEval: '10s' }],
    order_not_accepted: [
      { threshold: `rate<${maxNotAcceptedRate}`, abortOnFail: true, delayAbortEval: '10s' },
    ],
  };
}

// Idempotency: any duplicate order is a defect, so zero tolerance (plus the guard rail).
export const idempotencyThresholds = {
  ...stressThresholds,
  idempotency_violations: ['count==0'],
};

// --- Generic, HTTP-status-based versions (lib/outcome.js) ---
// For domains without documented business error codes (products, transactions, inquiry).
// Same guard-rail intent as stressThresholds above: abort on effective downtime or a
// broken test setup, don't fabricate SLA numbers here.

export function buildHttpGuardRailThresholds({ serverErrorMetric, clientErrorMetric }) {
  return {
    [serverErrorMetric]: [{ threshold: 'rate<0.5', abortOnFail: true, delayAbortEval: '30s' }],
    [clientErrorMetric]: [{ threshold: 'rate<0.5', abortOnFail: true, delayAbortEval: '10s' }],
  };
}

// LEGACY capacity test (3 POST /order variants): all requests are expected to succeed, so
// there is no abortOnFail guard rail here on purpose — a capacity run is meant to run to
// completion and report the numbers, not stop early. p95/error-rate limits are both
// operator-supplied (config/_legacy/capacity-profile.js), never guessed here.
export function buildCapacityThresholds({ p95Ms, maxNotAcceptedRate }) {
  return {
    http_req_duration: [`p(95)<${p95Ms}`],
    order_not_accepted: [`rate<${maxNotAcceptedRate}`],
  };
}

export function buildHttpBreakpointThresholds({
  serverErrorMetric,
  clientErrorMetric,
  notSuccessMetric,
  p95Ms,
  maxNotAcceptedRate,
}) {
  return {
    ...buildHttpGuardRailThresholds({ serverErrorMetric, clientErrorMetric }),
    http_req_duration: [{ threshold: `p(95)<${p95Ms}`, abortOnFail: true, delayAbortEval: '10s' }],
    [notSuccessMetric]: [
      { threshold: `rate<${maxNotAcceptedRate}`, abortOnFail: true, delayAbortEval: '10s' },
    ],
  };
}