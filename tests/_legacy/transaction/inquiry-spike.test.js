// tests/_legacy/transaction/inquiry-spike.test.js
// LEGACY v2 — POST /api/v2/transaction/inquiry. Quote only; reaches the supplier, writes nothing.
//
// ⚠️ BLOCKED + CAUTION: no valid inquiry product on staging yet (see inquiry-smoke.test.js), and
// inquiry calls the supplier on every request — coordinate before running real load.

import { buildSpikeScenario } from '../../../scenarios/spike.js';
import { spikeProfile } from '../../../config/spike-profile.js';
import { buildHttpGuardRailThresholds } from '../../../config/thresholds.js';
import { postInquiry, inquiryMetrics } from '../../../services/_legacy/transaction-read.service.js';

export const options = {
  scenarios: buildSpikeScenario(spikeProfile),
  thresholds: buildHttpGuardRailThresholds(inquiryMetrics),
};

export default function () {
  postInquiry();
}
