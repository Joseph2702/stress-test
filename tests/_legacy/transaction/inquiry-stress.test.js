// tests/_legacy/transaction/inquiry-stress.test.js
// LEGACY v2 — POST /api/v2/transaction/inquiry. Quote only; reaches the supplier, writes nothing.
//
// ⚠️ BLOCKED + CAUTION: (1) no valid inquiry product on staging yet (see inquiry-smoke.test.js),
// so this only exercises the error path until INQUIRY_PRODUCT_CODE/ID is set; (2) inquiry calls
// the supplier on every request — coordinate before running real load. No STRESS_CONFIRM needed
// (no transaction is created), but don't run this blind at high rate against the supplier.

import { buildStressScenario } from '../../../scenarios/stress.js';
import { stressProfile } from '../../../config/stress-profile.js';
import { buildHttpGuardRailThresholds } from '../../../config/thresholds.js';
import { postInquiry, inquiryMetrics } from '../../../services/_legacy/transaction-read.service.js';

export const options = {
  scenarios: buildStressScenario(stressProfile),
  thresholds: buildHttpGuardRailThresholds(inquiryMetrics),
};

export default function () {
  postInquiry();
}
