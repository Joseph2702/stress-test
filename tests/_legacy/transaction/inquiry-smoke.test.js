// tests/_legacy/transaction/inquiry-smoke.test.js
// LEGACY v2 — POST /api/v2/transaction/inquiry. Quote only; reaches the supplier, writes nothing.
//
// ⚠️ BLOCKED: staging has no valid inquiry product yet. The usual prepaid product_id (255) is
// rejected (5003 invalid biller product) and PLN-PASCA is closed (1001). Until Backend provides
// a billable postpaid product, set INQUIRY_PRODUCT_CODE (or INQUIRY_PRODUCT_ID) + INQUIRY_CUSTOMER_NUMBER
// in .env.staging; this smoke will FAIL the checks==1 threshold until then (expected).

import { sleep } from 'k6';
import { smokeScenario } from '../../../scenarios/smoke.js';
import { smokeThresholds } from '../../../config/thresholds.js';
import { postInquiry } from '../../../services/_legacy/transaction-read.service.js';

export const options = {
  scenarios: smokeScenario,
  thresholds: smokeThresholds,
};

export default function () {
  postInquiry();
  sleep(1);
}
