// lib/code-outcome-recorder.js
// Records one response per logical endpoint, classified by the business `code` in the body
// (NOT the HTTP status — these v2 endpoints carry the real outcome in the body envelope).
// Shared by the legacy read endpoints (inquiry, history, status), each with its own `domain`
// so metrics split per endpoint. Mirrors the status-based lib/http-outcome-recorder.js, but
// keyed on body.code the way the legacy transaction endpoints work.

import { Counter, Rate } from 'k6/metrics';
import { RESPONSE_CODE_MEANINGS, SUCCESS_CODE } from '../config/_legacy/response-codes.js';

export function createCodeRecorder(domain) {
  const breakdown = new Counter(`${domain}_code_breakdown`);
  const serverError = new Rate(`${domain}_server_error`);
  const clientError = new Rate(`${domain}_client_error`);
  const notSuccess = new Rate(`${domain}_not_success`);

  const metricNames = {
    serverErrorMetric: `${domain}_server_error`,
    clientErrorMetric: `${domain}_client_error`,
    notSuccessMetric: `${domain}_not_success`,
  };

  function record(res, debug) {
    let body = null;
    try {
      body = res.json();
    } catch (e) {
      body = null;
    }
    const code = body && body.code !== undefined ? Number(body.code) : null;
    const meaning = code !== null ? RESPONSE_CODE_MEANINGS[code] || 'unmapped_code' : 'unparseable_body';
    const success = code === SUCCESS_CODE;
    // 5004 unknown error, 503 dependency down, HTTP 5xx, or no response = system-side.
    const isServerError = code === 5004 || code === 503 || res.status >= 500 || res.status === 0;

    if (debug) {
      console.log(`[${domain}] http=${res.status} code=${code} meaning=${meaning}`);
    }

    breakdown.add(1, { code: code !== null ? String(code) : 'none', meaning });
    serverError.add(isServerError);
    clientError.add(!success && !isServerError); // business/validation rejections
    notSuccess.add(!success);

    return { body, code, success };
  }

  return { metricNames, record };
}
