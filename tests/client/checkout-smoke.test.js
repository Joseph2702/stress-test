// tests/client/checkout-smoke.test.js
// Smoke: a few checkouts at minimal load (3 by default, see scenarios/smoke.js).
// WRITES REAL DATA (transaction + payment instrument at the PG) — per spec, small volume
// only, and TELL THE PG TEAM before running this, even as a smoke test.
//
// Needs CHECKOUT_PAYLOAD_JSON (see config/checkout.js) and CHECKOUT_CONFIRM=yes on the
// command line (never in .env.*).

import { sleep } from 'k6';
import { smokeScenario } from '../../scenarios/smoke.js';
import { smokeThresholds } from '../../config/thresholds.js';
import { postCheckout } from '../../services/client/checkout.service.js';

export const options = {
  scenarios: smokeScenario,
  thresholds: smokeThresholds,
};

export default function () {
  postCheckout();
  sleep(1); // think time
}
