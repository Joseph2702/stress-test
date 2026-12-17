// tests/client/inquiry-stress.test.js
// Stress: step-up arrival rate on POST /inquiry. Read-only (no confirmation guard), but
// spec marks it "moderate load" (calls Product and Order internally) — this is the test
// that answers the capacity question for that path. Needs INQUIRY_PAYLOAD_JSON.

import { buildStressScenario } from '../../scenarios/stress.js';
import { stressProfile } from '../../config/stress-profile.js';
import { buildHttpGuardRailThresholds } from '../../config/thresholds.js';
import { postInquiry, metricNames } from '../../services/client/inquiry.service.js';

export const options = {
  scenarios: buildStressScenario(stressProfile),
  thresholds: buildHttpGuardRailThresholds(metricNames),
};

export default function () {
  postInquiry();
}
