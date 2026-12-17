// tests/_legacy/transaction/history-stress.test.js
// LEGACY v2 — GET /api/v2/transaction/history. Read-only; no STRESS_CONFIRM needed.
// Step-up arrival rate. Guard rails abort on effective downtime or a broken test setup.

import { buildStressScenario } from '../../../scenarios/stress.js';
import { stressProfile } from '../../../config/stress-profile.js';
import { buildHttpGuardRailThresholds } from '../../../config/thresholds.js';
import { getHistory, historyMetrics } from '../../../services/_legacy/transaction-read.service.js';

export const options = {
  scenarios: buildStressScenario(stressProfile),
  thresholds: buildHttpGuardRailThresholds(historyMetrics),
};

export default function () {
  getHistory();
}
