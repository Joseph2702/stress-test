// tests/client/transactions-spike.test.js
// Spike: steady base -> sudden jump -> peak -> drop -> recovery, on GET /transactions.
// Read-only, "aman untuk load test" per spec — no confirmation guard needed.

import { buildSpikeScenario } from '../../scenarios/spike.js';
import { spikeProfile } from '../../config/spike-profile.js';
import { buildHttpGuardRailThresholds } from '../../config/thresholds.js';
import { getTransactions, metricNames } from '../../services/client/transactions.service.js';

export const options = {
  scenarios: buildSpikeScenario(spikeProfile),
  thresholds: buildHttpGuardRailThresholds(metricNames),
};

export default function () {
  getTransactions({ limit: 10 });
}
