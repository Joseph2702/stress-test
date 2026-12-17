// tests/_legacy/transaction/status-spike.test.js
// LEGACY v2 — GET /api/v2/transaction/status. Read-only; no STRESS_CONFIRM needed.
// Spike: steady base -> sudden jump to peak -> recovery, on one known reference_id.

import { buildSpikeScenario } from '../../../scenarios/spike.js';
import { spikeProfile } from '../../../config/spike-profile.js';
import { buildHttpGuardRailThresholds } from '../../../config/thresholds.js';
import { getStatus, statusMetrics } from '../../../services/_legacy/transaction-read.service.js';
import { requireStatusReferenceId } from '../../../config/_legacy/transaction-read.js';

const REFERENCE_ID = requireStatusReferenceId();

export const options = {
  scenarios: buildSpikeScenario(spikeProfile),
  thresholds: buildHttpGuardRailThresholds(statusMetrics),
};

export default function () {
  getStatus(REFERENCE_ID);
}
