// tests/_legacy/transaction/history-spike.test.js
// LEGACY v2 — GET /api/v2/transaction/history. Read-only; no STRESS_CONFIRM needed.
// Spike: steady base -> sudden jump to peak -> recovery. Does it absorb a burst and recover?

import { buildSpikeScenario } from '../../../scenarios/spike.js';
import { spikeProfile } from '../../../config/spike-profile.js';
import { buildHttpGuardRailThresholds } from '../../../config/thresholds.js';
import { getHistory, historyMetrics } from '../../../services/_legacy/transaction-read.service.js';

export const options = {
  scenarios: buildSpikeScenario(spikeProfile),
  thresholds: buildHttpGuardRailThresholds(historyMetrics),
};

export default function () {
  getHistory();
}
