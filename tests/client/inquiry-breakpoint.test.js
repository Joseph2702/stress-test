// tests/client/inquiry-breakpoint.test.js
// Breakpoint: ramp POST /inquiry until p95 latency or the not-accepted rate crosses its
// limit; the test aborts there. Needs INQUIRY_PAYLOAD_JSON. A non-zero exit code is
// EXPECTED when a limit is crossed.

import { buildBreakpointScenario } from '../../scenarios/stress.js';
import { breakpointProfile } from '../../config/breakpoint-profile.js';
import { buildHttpBreakpointThresholds } from '../../config/thresholds.js';
import { postInquiry, metricNames } from '../../services/client/inquiry.service.js';

export const options = {
  scenarios: buildBreakpointScenario(breakpointProfile),
  thresholds: buildHttpBreakpointThresholds({
    ...metricNames,
    p95Ms: breakpointProfile.p95Ms,
    maxNotAcceptedRate: breakpointProfile.maxNotAcceptedRate,
  }),
};

export default function () {
  postInquiry();
}
