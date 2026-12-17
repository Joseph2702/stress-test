// tests/_legacy/transaction/history-breakpoint.test.js
// LEGACY v2 — GET /api/v2/transaction/history. Read-only; no STRESS_CONFIRM needed.
// Breakpoint: ramp the rate up until p95 latency or the not-success rate crosses its limit;
// the test aborts there. A non-zero exit code is the expected finding (the abort point IS the result).

import { buildBreakpointScenario } from '../../../scenarios/stress.js';
import { breakpointProfile } from '../../../config/breakpoint-profile.js';
import { buildHttpBreakpointThresholds } from '../../../config/thresholds.js';
import { getHistory, historyMetrics } from '../../../services/_legacy/transaction-read.service.js';

export const options = {
  scenarios: buildBreakpointScenario(breakpointProfile),
  thresholds: buildHttpBreakpointThresholds({
    ...historyMetrics,
    p95Ms: breakpointProfile.p95Ms,
    maxNotAcceptedRate: breakpointProfile.maxNotAcceptedRate,
  }),
};

export default function () {
  getHistory();
}
