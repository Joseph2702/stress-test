// tests/_legacy/transaction/history-smoke.test.js
// LEGACY v2 — GET /api/v2/transaction/history. Read-only (our DB, not the supplier).
// Smoke: a few calls at minimal load to verify access, auth and response shape. Run first.

import { sleep } from 'k6';
import { smokeScenario } from '../../../scenarios/smoke.js';
import { smokeThresholds } from '../../../config/thresholds.js';
import { getHistory } from '../../../services/_legacy/transaction-read.service.js';

export const options = {
  scenarios: smokeScenario,
  thresholds: smokeThresholds,
};

export default function () {
  getHistory();
  sleep(1);
}
