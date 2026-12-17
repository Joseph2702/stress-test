// tests/client/inquiry-smoke.test.js
// Smoke: a few inquiries at minimal load. Needs INQUIRY_PAYLOAD_JSON (see
// config/inquiry.js) — the request body fields are not documented here, so the operator
// supplies the real JSON once the spec confirms them. Run this BEFORE inquiry-stress/spike/breakpoint.

import { sleep } from 'k6';
import { smokeScenario } from '../../scenarios/smoke.js';
import { smokeThresholds } from '../../config/thresholds.js';
import { postInquiry } from '../../services/client/inquiry.service.js';

export const options = {
  scenarios: smokeScenario,
  thresholds: smokeThresholds,
};

export default function () {
  postInquiry();
  sleep(1); // think time
}
