// tests/client/transactions-stress.test.js
// Stress: step-up arrival rate on GET /transactions. Read-only, "aman untuk load test" per
// spec — no confirmation guard needed.

import { buildStressScenario } from '../../scenarios/stress.js';
import { stressProfile } from '../../config/stress-profile.js';
import { buildHttpGuardRailThresholds } from '../../config/thresholds.js';
import { getTransactions, metricNames } from '../../services/client/transactions.service.js';

export const options = {
  scenarios: buildStressScenario(stressProfile),
  thresholds: buildHttpGuardRailThresholds(metricNames),
};

export default function () {
  getTransactions({ limit: 10 });
}
