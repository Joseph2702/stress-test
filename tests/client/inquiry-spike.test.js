// tests/client/inquiry-spike.test.js
// Spike: steady base -> sudden jump -> peak -> drop -> recovery, on POST /inquiry.
// Read-only (no confirmation guard). Needs INQUIRY_PAYLOAD_JSON.

import { buildSpikeScenario } from '../../scenarios/spike.js';
import { spikeProfile } from '../../config/spike-profile.js';
import { buildHttpGuardRailThresholds } from '../../config/thresholds.js';
import { postInquiry, metricNames } from '../../services/client/inquiry.service.js';

export const options = {
  scenarios: buildSpikeScenario(spikeProfile),
  thresholds: buildHttpGuardRailThresholds(metricNames),
};

export default function () {
  postInquiry();
}
