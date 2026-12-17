// services/ops/health.service.js
// GET /api/health/liveness, /api/health/readiness — no auth. Response body shape is not
// documented yet, so only HTTP status is checked (see Rule 4, docs/project-brief.md: don't
// invent response structures). Tighten the check once a sample response is available.

import { check } from 'k6';
import { get } from '../../lib/http-client.js';
import { opsEndpoints } from '../../config/ops-endpoints.js';

export function checkLiveness() {
  const endpoint = opsEndpoints.liveness;
  const res = get(endpoint.path, endpoint.name, { auth: false });
  check(res, { 'liveness: status 200': (r) => r.status === 200 });
  return res;
}

export function checkReadiness() {
  const endpoint = opsEndpoints.readiness;
  const res = get(endpoint.path, endpoint.name, { auth: false });
  check(res, { 'readiness: status 200': (r) => r.status === 200 });
  return res;
}
