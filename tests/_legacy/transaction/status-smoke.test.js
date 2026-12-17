// tests/_legacy/transaction/status-smoke.test.js
// LEGACY v2 — GET /api/v2/transaction/status?reference_id=... Read-only (our DB).
// Smoke: a few calls at minimal load. Needs STATUS_REFERENCE_ID (a reference_id that
// exists on staging — e.g. one from a GET history row). Run first.

import { sleep } from 'k6';
import { smokeScenario } from '../../../scenarios/smoke.js';
import { smokeThresholds } from '../../../config/thresholds.js';
import { getStatus } from '../../../services/_legacy/transaction-read.service.js';
import { requireStatusReferenceId } from '../../../config/_legacy/transaction-read.js';

const REFERENCE_ID = requireStatusReferenceId();

export const options = {
  scenarios: smokeScenario,
  thresholds: smokeThresholds,
};

export default function () {
  getStatus(REFERENCE_ID);
  sleep(1);
}
