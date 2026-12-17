// services/client/inquiry.service.js
// POST /inquiry — read-only, but spec marks it "moderate load" (calls Product and Order
// internally). No confirmation guard: it does not write data.
//
// Default payload comes from config/inquiry.js (INQUIRY_PAYLOAD_JSON) — this service does
// not hardcode field names, since they are not documented yet (Rule 4, project-brief.md).
// Pass an explicit payload to override it for a one-off call.

import { check } from 'k6';
import { post } from '../../lib/http-client.js';
import { createOutcomeRecorder } from '../../lib/http-outcome-recorder.js';
import { config } from '../../config/env.js';
import { clientConfig } from '../../config/client.js';
import { clientEndpoints } from '../../config/client-endpoints.js';
import { inquiryConfig } from '../../config/inquiry.js';

const recorder = createOutcomeRecorder('inquiry');
export const metricNames = recorder.metricNames;

function authHeaders() {
  return { Authorization: `Bearer ${clientConfig.authToken}` };
}

export function postInquiry(payload = inquiryConfig.payload) {
  const endpoint = clientEndpoints.inquiry;
  const res = post(endpoint.path, payload, endpoint.name, { auth: false, headers: authHeaders() });
  recorder.record(res);

  if (config.debug) {
    console.log(`[${endpoint.name}] status=${res.status} body=${res.body}`);
  }

  check(res, {
    'inquiry: status 2xx': (r) => r.status >= 200 && r.status < 300,
  });
  return res;
}
