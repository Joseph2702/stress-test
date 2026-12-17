// tests/_legacy/transaction/status-breakpoint.test.js
// LEGACY v2 — GET /api/v2/transaction/status. Read-only; no STRESS_CONFIRM needed.
// Breakpoint: ramp the rate up until p95 latency or the not-success rate crosses its limit;
// the test aborts there (the abort point IS the result; a non-zero exit code is expected).

import { buildBreakpointScenario } from '../../../scenarios/stress.js';
import { breakpointProfile } from '../../../config/breakpoint-profile.js';
import { buildHttpBreakpointThresholds } from '../../../config/thresholds.js';
import { getStatus, statusMetrics } from '../../../services/_legacy/transaction-read.service.js';
import { requireStatusReferenceId } from '../../../config/_legacy/transaction-read.js';

const REFERENCE_ID = requireStatusReferenceId();

export const options = {
  scenarios: buildBreakpointScenario(breakpointProfile),
  thresholds: buildHttpBreakpointThresholds({
    ...statusMetrics,
    p95Ms: breakpointProfile.p95Ms,
    maxNotAcceptedRate: breakpointProfile.maxNotAcceptedRate,
  }),
};

export default function () {
  getStatus(REFERENCE_ID);
}
