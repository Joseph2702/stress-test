// services/_legacy/transaction.service.js
// LEGACY: PPOB v2 API, retired in favor of the mini-app client API (see services/client/).
// Kept as-is so existing staging data/history stays reproducible; not actively developed.
//
// POST /api/v2/transaction/request, based on the sample request/responses from the team.
//
// Contract used here:
//   success: body { code: 200, message: "success", data: { transaction_id, reference_id, status, ... } }
//   failure: body { code, message, error: [...] }
// The HTTP status for each case is NOT documented, so results are classified by body.code,
// and the HTTP status is only recorded as a tag.
// NOT covered: final status after PENDING (needs the status endpoint spec) and callbacks.

import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import { post, postParallel } from '../../lib/http-client.js';
import { newReferenceId, newIdempotencyKey } from '../../lib/ids.js';
import { config, requireConfirmation } from '../../config/env.js';
import { endpoints } from '../../config/_legacy/endpoints.js';
import { transactionConfig } from '../../config/_legacy/transaction.js';

// This test creates REAL orders and consumes test balance: explicit opt-in on the command
// line. Evaluated at import time so no test can skip it (moved here from the formerly
// shared config/load-generator.js, which is now domain-neutral).
requireConfirmation('STRESS_CONFIRM');

const endpoint = endpoints.transactionRequest;
const SUCCESS_CODE = 200;

// Meaning of the business error codes seen in the samples.
const OUTCOME_BY_CODE = {
  429: 'rate_limited', // too many requests
  503: 'system_error', // wallet service unavailable
  5004: 'system_error', // unknown error
  3003: 'duplicate', // duplicate transaction error
  1001: 'data_error', // product temporary closed
  2003: 'data_error', // invalid api key
  2013: 'data_error', // inquiry is expired
  2015: 'data_error', // user inactive
  5002: 'data_error', // invalid customer number
};

// Business-level outcomes, tagged so Grafana/JSON output can split by result and code.
const orderOutcomes = new Counter('order_outcomes');
// Server-side failure or no response (guard rail).
const orderServerError = new Rate('order_server_error');
// Wrong test data / account setup; load is meaningless when this is high (guard rail).
const orderDataError = new Rate('order_data_error');
// Anything that did not produce a transaction.
const orderNotAccepted = new Rate('order_not_accepted');
// More than one transaction created for one reference_id. Must stay at zero.
const idempotencyViolations = new Counter('idempotency_violations');

function parseBody(res) {
  try {
    return res.json();
  } catch (e) {
    return null;
  }
}

function classify(res, body) {
  if (res.status === 0) return 'network_error';
  const code = body ? Number(body.code) : NaN;
  if (OUTCOME_BY_CODE[code]) return OUTCOME_BY_CODE[code];
  if (res.status === 429) return 'rate_limited';
  if (res.status >= 500) return 'system_error';
  if (res.status >= 200 && res.status < 300 && code === SUCCESS_CODE) return 'success';
  return 'unknown';
}

// Records metrics for one response and returns what the caller needs.
function record(res) {
  const body = parseBody(res);
  const outcome = classify(res, body);

  if (config.debug) {
    console.log(`[${endpoint.name}] http=${res.status} outcome=${outcome} body=${res.body}`);
  }

  orderOutcomes.add(1, {
    outcome,
    code: body && body.code !== undefined ? String(body.code) : '',
    http_status: String(res.status),
  });
  orderServerError.add(outcome === 'system_error' || outcome === 'network_error');
  orderDataError.add(outcome === 'data_error');
  orderNotAccepted.add(outcome !== 'success');
  return { body, outcome };
}

function buildOrder() {
  const referenceId = newReferenceId(transactionConfig.referencePrefix);
  const headers = {};
  if (transactionConfig.idempotencyHeader) {
    headers[transactionConfig.idempotencyHeader] = newIdempotencyKey();
  }
  const payload = {
    customer_number: transactionConfig.customerNumber,
    reference_id: referenceId,
  };
  // Exactly one of the two, per transactionConfig's own validation.
  if (transactionConfig.productId) {
    payload.product_id = Number(transactionConfig.productId);
  } else {
    payload.product_code = transactionConfig.productCode;
  }
  return { referenceId, headers, payload };
}

// One transaction, one request. Used by smoke, stress, spike and breakpoint.
export function createOrder() {
  const { referenceId, headers, payload } = buildOrder();

  const res = post(endpoint.path, payload, endpoint.name, { headers });
  const { body, outcome } = record(res);

  const accepted = check(res, {
    'order: success (code 200)': () => outcome === 'success',
  });

  // Business validation only when the transaction was accepted.
  if (accepted) {
    const data = body.data || {};
    check(data, {
      'order: reference_id echoed': (d) => d.reference_id === referenceId,
      'order: has transaction_id': (d) => typeof d.transaction_id === 'string' && d.transaction_id !== '',
      'order: has status': (d) => typeof d.status === 'string' && d.status !== '',
    });
    // Only meaningful when the request itself sent product_code (product_id is resolved
    // server-side to a product_code we don't know in advance).
    if (payload.product_code) {
      check(data, {
        'order: product_code echoed': (d) => d.product_code === payload.product_code,
      });
    }
  }

  return res;
}

// The same transaction (same reference_id, headers and body) sent `parallel` times at once.
// Expected: at most ONE transaction is created. Rejecting duplicates (e.g. code 3003) or
// replaying the same transaction_id are both fine. Two different transaction_ids are not.
export function createOrderConcurrently(parallel) {
  const { referenceId, headers, payload } = buildOrder();

  const responses = postParallel(endpoint.path, payload, endpoint.name, parallel, { headers });

  const transactionIds = new Set();
  for (const res of responses) {
    const { body, outcome } = record(res);
    if (outcome === 'success' && body.data) {
      transactionIds.add(body.data.transaction_id);
    }
  }

  const ok = check(responses, {
    'duplicate: one transaction per reference_id': () => transactionIds.size <= 1,
  });

  if (!ok) {
    idempotencyViolations.add(1);
    console.error(
      `[duplicate transaction] reference_id=${referenceId} distinct_transaction_ids=${transactionIds.size}`
    );
  }

  return responses;
}
