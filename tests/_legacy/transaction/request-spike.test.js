// tests/_legacy/transaction/request-spike.test.js
// LEGACY (PPOB v2, retired — see services/client/ for the mini-app API).
// Spike: steady base -> sudden jump -> peak -> drop -> recovery.
// Creates MANY real orders and consumes test balance. Requires STRESS_CONFIRM=yes.

import { buildSpikeScenario } from '../../../scenarios/spike.js';
import { spikeProfile } from '../../../config/spike-profile.js';
import { stressThresholds } from '../../../config/thresholds.js';
import { createOrder } from '../../../services/_legacy/transaction.service.js';

export const options = {
  scenarios: buildSpikeScenario(spikeProfile),
  thresholds: stressThresholds,
};

export default function () {
  createOrder();
}
