// tests/_legacy/transaction/inquiry-breakpoint.test.js
// LEGACY v2 — POST /api/v2/transaction/inquiry. Quote only; reaches the supplier, writes nothing.
//
// ⚠️ BLOCKED + CAUTION: no valid inquiry product on staging yet (see inquiry-smoke.test.js), and
// inquiry calls the supplier on every request — coordinate before running real load. The abort
// point IS the result (a non-zero exit code is the expected finding).

import { buildBreakpointScenario } from '../../../scenarios/stress.js';
import { breakpointProfile } from '../../../config/breakpoint-profile.js';
import { buildHttpBreakpointThresholds } from '../../../config/thresholds.js';
import { postInquiry, inquiryMetrics } from '../../../services/_legacy/transaction-read.service.js';

export const options = {
  scenarios: buildBreakpointScenario(breakpointProfile),
  thresholds: buildHttpBreakpointThresholds({
    ...inquiryMetrics,
    p95Ms: breakpointProfile.p95Ms,
    maxNotAcceptedRate: breakpointProfile.maxNotAcceptedRate,
  }),
};

export default function () {
  postInquiry();
}
