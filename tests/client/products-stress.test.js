// tests/client/products-stress.test.js
// Stress: step-up arrival rate on GET /products. Read-only, "aman untuk load test" per
// spec — no confirmation guard needed. Guard rails only (no SLA numbers): see
// config/thresholds.js#buildHttpGuardRailThresholds.

import { buildStressScenario } from '../../scenarios/stress.js';
import { stressProfile } from '../../config/stress-profile.js';
import { buildHttpGuardRailThresholds } from '../../config/thresholds.js';
import { getProducts, metricNames } from '../../services/client/products.service.js';

export const options = {
  scenarios: buildStressScenario(stressProfile),
  thresholds: buildHttpGuardRailThresholds(metricNames),
};

export default function () {
  // No sleep: arrival-rate executors control the pacing.
  getProducts({ limit: 10 });
}
