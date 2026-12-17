// services/ops/metrics.service.js
// GET /api/metrics — no auth. Likely a Prometheus text-format body, not JSON, so only
// HTTP status is checked.

import { check } from 'k6';
import { get } from '../../lib/http-client.js';
import { opsEndpoints } from '../../config/ops-endpoints.js';

export function getMetrics() {
  const endpoint = opsEndpoints.metrics;
  const res = get(endpoint.path, endpoint.name, { auth: false });
  check(res, { 'metrics: status 200': (r) => r.status === 200 });
  return res;
}
