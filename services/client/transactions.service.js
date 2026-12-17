// services/client/transactions.service.js
// GET /transactions, GET /transactions/{transaction_id} — read-only, safe for load test.
// Response body shape is not documented yet: checks are HTTP-status + "body is JSON" only,
// and outcomes are classified generically by HTTP status (lib/outcome.js) — see
// services/client/products.service.js for the same pattern and its rationale.

import { check } from 'k6';
import { get } from '../../lib/http-client.js';
import { toQueryString } from '../../lib/query.js';
import { createOutcomeRecorder } from '../../lib/http-outcome-recorder.js';
import { config } from '../../config/env.js';
import { clientConfig } from '../../config/client.js';
import { clientEndpoints } from '../../config/client-endpoints.js';

const recorder = createOutcomeRecorder('transactions');
export const metricNames = recorder.metricNames;

function authHeaders() {
  return { Authorization: `Bearer ${clientConfig.authToken}` };
}

function isJson(res) {
  try {
    res.json();
    return true;
  } catch (e) {
    return false;
  }
}

// params: { limit, cursor } — both optional, per spec.
export function getTransactions(params = {}) {
  const endpoint = clientEndpoints.transactions;
  const qs = toQueryString({ limit: params.limit, cursor: params.cursor });

  const res = get(`${endpoint.path}${qs}`, endpoint.name, { auth: false, headers: authHeaders() });
  recorder.record(res);

  if (config.debug) {
    console.log(`[${endpoint.name}] status=${res.status} body=${res.body}`);
  }

  check(res, {
    'transactions: status 200': (r) => r.status === 200,
    'transactions: body is JSON': () => isJson(res),
  });
  return res;
}

export function getTransactionDetail(transactionId) {
  const endpoint = clientEndpoints.transactionDetail(transactionId);
  const res = get(endpoint.path, endpoint.name, { auth: false, headers: authHeaders() });
  recorder.record(res);

  if (config.debug) {
    console.log(`[${endpoint.name}] status=${res.status} body=${res.body}`);
  }

  check(res, {
    'transaction detail: status 200': (r) => r.status === 200,
    'transaction detail: body is JSON': () => isJson(res),
  });
  return res;
}
