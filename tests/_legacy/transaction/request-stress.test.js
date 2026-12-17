// tests/_legacy/transaction/request-stress.test.js
// LEGACY (PPOB v2, retired — see services/client/ for the mini-app API).
// Stress: step-up arrival rate on POST /api/v2/transaction/request.
// Creates MANY staging transactions and consumes test balance. Requires STRESS_CONFIRM=yes.

import { buildStressScenario } from '../../../scenarios/stress.js';
import { stressProfile } from '../../../config/stress-profile.js';
import { stressThresholds } from '../../../config/thresholds.js';
import { createOrder } from '../../../services/_legacy/transaction.service.js';

export const options = {
  scenarios: buildStressScenario(stressProfile),
  thresholds: stressThresholds,
};

export default function () {
  // No sleep: arrival-rate executors control the pacing.
  createOrder();
}
