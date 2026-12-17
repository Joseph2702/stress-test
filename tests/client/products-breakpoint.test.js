// tests/client/products-breakpoint.test.js
// Breakpoint: ramp GET /products until p95 latency or the not-accepted rate crosses its
// limit; the test aborts there. A non-zero exit code is EXPECTED when a limit is crossed.

import { buildBreakpointScenario } from '../../scenarios/stress.js';
import { breakpointProfile } from '../../config/breakpoint-profile.js';
import { buildHttpBreakpointThresholds } from '../../config/thresholds.js';
import { getProducts, metricNames } from '../../services/client/products.service.js';

export const options = {
  scenarios: buildBreakpointScenario(breakpointProfile),
  thresholds: buildHttpBreakpointThresholds({
    ...metricNames,
    p95Ms: breakpointProfile.p95Ms,
    maxNotAcceptedRate: breakpointProfile.maxNotAcceptedRate,
  }),
};

export default function () {
  getProducts({ limit: 10 });
}
