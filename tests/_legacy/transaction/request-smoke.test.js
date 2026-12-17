// tests/_legacy/transaction/request-smoke.test.js
// LEGACY (PPOB v2, retired — see services/client/ for the mini-app API).
// Smoke: a few orders at minimal load to verify access, auth, test data and checks.
// Creates real orders (3 by default, see scenarios/smoke.js). Run this BEFORE stress.

import { sleep } from 'k6';
import { smokeScenario } from '../../../scenarios/smoke.js';
import { smokeThresholds } from '../../../config/thresholds.js';
import { createOrder } from '../../../services/_legacy/transaction.service.js';

export const options = {
  scenarios: smokeScenario,
  thresholds: smokeThresholds,
};

export default function () {
  createOrder();
  sleep(1); // think time
}
