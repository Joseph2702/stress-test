// tests/_legacy/transaction/status-stress.test.js
// LEGACY v2 — GET /api/v2/transaction/status. Read-only; no STRESS_CONFIRM needed.
// Step-up arrival rate on one known reference_id (STATUS_REFERENCE_ID). Guard rails abort
// on effective downtime or a broken test setup.

import { buildStressScenario } from '../../../scenarios/stress.js';
import { stressProfile } from '../../../config/stress-profile.js';
import { buildHttpGuardRailThresholds } from '../../../config/thresholds.js';
import { getStatus, statusMetrics } from '../../../services/_legacy/transaction-read.service.js';
import { requireStatusReferenceId } from '../../../config/_legacy/transaction-read.js';

const REFERENCE_ID = requireStatusReferenceId();

export const options = {
  scenarios: buildStressScenario(stressProfile),
  thresholds: buildHttpGuardRailThresholds(statusMetrics),
};

export default function () {
  getStatus(REFERENCE_ID);
}
