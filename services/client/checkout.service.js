// services/client/checkout.service.js
// POST /checkout — WRITES DATA: creates a transaction and a payment instrument at the
// Payment Gateway. Per spec: small volume only, coordinate with the PG team before testing
// (docs/project-brief.md §8, Payment Aggregator Safety — never assume staging is safe just
// because it's staging). Idempotency-Key is mandatory per spec: generated fresh per call
// (or once per batch, for the concurrent-duplicate variant below).
//
// Default payload comes from config/checkout.js (CHECKOUT_PAYLOAD_JSON) — this service does
// not hardcode field names, since they are not documented yet (Rule 4, project-brief.md).

import { check } from 'k6';
import { post, postParallel } from '../../lib/http-client.js';
import { newIdempotencyKey } from '../../lib/ids.js';
import { createOutcomeRecorder } from '../../lib/http-outcome-recorder.js';
import { config, requireConfirmation } from '../../config/env.js';
import { clientConfig } from '../../config/client.js';
import { clientEndpoints } from '../../config/client-endpoints.js';
import { checkoutConfig } from '../../config/checkout.js';

// Opt-in guard, evaluated once at import time so no test can skip it (same pattern as
// services/_legacy/transaction.service.js's STRESS_CONFIRM). Passed on the command line,
// never in .env.*.
requireConfirmation('CHECKOUT_CONFIRM');

const recorder = createOutcomeRecorder('checkout');
export const metricNames = recorder.metricNames;

function checkoutHeaders(idempotencyKey) {
  return {
    Authorization: `Bearer ${clientConfig.authToken}`,
    'Idempotency-Key': idempotencyKey,
  };
}

export function postCheckout(payload = checkoutConfig.payload) {
  const endpoint = clientEndpoints.checkout;
  const res = post(endpoint.path, payload, endpoint.name, {
    auth: false,
    headers: checkoutHeaders(newIdempotencyKey()),
  });
  recorder.record(res);

  if (config.debug) {
    console.log(`[${endpoint.name}] status=${res.status} body=${res.body}`);
  }

  check(res, {
    'checkout: status 2xx': (r) => r.status >= 200 && r.status < 300,
  });
  return res;
}

// Sends `parallel` identical checkout requests (same payload + same Idempotency-Key) at
// once. Exercises duplicate-submission behavior under concurrency.
//
// NOT YET a real idempotency assertion: the response field that would name the created
// transaction (to check "at most one transaction per Idempotency-Key") is not documented,
// so this only records HTTP-level outcomes. Run with DEBUG=1 to inspect the raw bodies and
// confirm the field name, then tighten this the way
// services/_legacy/transaction.service.js#createOrderConcurrently does.
export function postCheckoutConcurrently(payload = checkoutConfig.payload, parallel) {
  const endpoint = clientEndpoints.checkout;
  const idempotencyKey = newIdempotencyKey();

  const responses = postParallel(endpoint.path, payload, endpoint.name, parallel, {
    auth: false,
    headers: checkoutHeaders(idempotencyKey),
  });

  for (const res of responses) {
    recorder.record(res);
    if (config.debug) {
      console.log(`[${endpoint.name}] idempotency_key=${idempotencyKey} status=${res.status} body=${res.body}`);
    }
  }

  check(responses, {
    'checkout duplicate: at least one 2xx response': () => responses.some((r) => r.status >= 200 && r.status < 300),
  });
  return responses;
}
