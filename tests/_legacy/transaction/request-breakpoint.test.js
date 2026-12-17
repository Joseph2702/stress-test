// tests/_legacy/transaction/request-breakpoint.test.js
// LEGACY (PPOB v2, retired — see services/client/ for the mini-app API).
// Breakpoint: ramp the rate steadily until p95 latency or the not-accepted rate crosses
// its limit; the test aborts there. Requires STRESS_CONFIRM=yes. Creates real orders.
// A non-zero exit code is EXPECTED when a limit is crossed: that is the finding.

import { buildBreakpointScenario } from '../../../scenarios/stress.js';
import { breakpointProfile } from '../../../config/breakpoint-profile.js';
import { buildBreakpointThresholds } from '../../../config/thresholds.js';
import { createOrder } from '../../../services/_legacy/transaction.service.js';

export const options = {
  scenarios: buildBreakpointScenario(breakpointProfile),
  thresholds: buildBreakpointThresholds(breakpointProfile),
};

export default function () {
  createOrder();
}
