// tests/client/checkout-duplicate.test.js
// Concurrent duplicates: N identical checkout requests (same payload + same
// Idempotency-Key) sent at once, at a constant rate. WRITES REAL DATA — small volume only,
// tell the PG team first (same as checkout-smoke.test.js).
//
// NOT a proven idempotency guarantee yet: see the comment on
// services/client/checkout.service.js#postCheckoutConcurrently — the field that would name
// the created transaction is not documented, so this only records HTTP-level outcomes.
// Run with DEBUG=1 and inspect the bodies to find that field, then tighten the check.
//
// Needs CHECKOUT_PAYLOAD_JSON and CHECKOUT_CONFIRM=yes on the command line.

import { buildConstantRateScenario } from '../../scenarios/constant-rate.js';
import { idempotencyProfile } from '../../config/idempotency-profile.js';
import { buildHttpGuardRailThresholds } from '../../config/thresholds.js';
import { postCheckoutConcurrently, metricNames } from '../../services/client/checkout.service.js';

export const options = {
  scenarios: buildConstantRateScenario('checkout_duplicate', idempotencyProfile),
  thresholds: buildHttpGuardRailThresholds(metricNames),
  // Allow all duplicates of one iteration to really run in parallel
  batch: idempotencyProfile.parallel,
  batchPerHost: idempotencyProfile.parallel,
};

export default function () {
  postCheckoutConcurrently(undefined, idempotencyProfile.parallel);
}
