// tests/_legacy/transaction/request-idempotency.test.js
// LEGACY (PPOB v2, retired — see services/client/ for the mini-app API).
// Concurrent duplicates: N identical requests (same reference_id + body) at once,
// at a constant rate. The API must create at most one transaction per reference_id.
// Requires STRESS_CONFIRM=yes. Creates real transactions (one per iteration).

import { buildConstantRateScenario } from '../../../scenarios/constant-rate.js';
import { idempotencyProfile } from '../../../config/idempotency-profile.js';
import { idempotencyThresholds } from '../../../config/thresholds.js';
import { createOrderConcurrently } from '../../../services/_legacy/transaction.service.js';

export const options = {
  scenarios: buildConstantRateScenario('idempotency', idempotencyProfile),
  thresholds: idempotencyThresholds,
  // Allow all duplicates of one iteration to really run in parallel
  batch: idempotencyProfile.parallel,
  batchPerHost: idempotencyProfile.parallel,
};

export default function () {
  createOrderConcurrently(idempotencyProfile.parallel);
}
