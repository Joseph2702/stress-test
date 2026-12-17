// tests/ops/ops-smoke.test.js
// Smoke: operational endpoints, no auth. Safe to run anytime (B.1-B.3 in the spec).

import { sleep } from 'k6';
import { smokeScenario } from '../../scenarios/smoke.js';
import { smokeThresholds } from '../../config/thresholds.js';
import { checkLiveness, checkReadiness } from '../../services/ops/health.service.js';
import { getMetrics } from '../../services/ops/metrics.service.js';

export const options = {
  scenarios: smokeScenario,
  thresholds: smokeThresholds,
};

export default function () {
  checkLiveness();
  checkReadiness();
  getMetrics();
  sleep(1); // think time
}
