// services/client/products.service.js
// GET /products, GET /products/{product_code} — read-only, safe for load test per spec.
// Response body shape is not documented yet: checks are HTTP-status + "body is JSON" only
// (Rule 4, docs/project-brief.md — don't invent response structures). Outcomes are
// classified generically by HTTP status (lib/outcome.js) for the same reason. Add
// field-level checks / business-code classification once a sample response is confirmed.

import { check } from 'k6';
import { get } from '../../lib/http-client.js';
import { toQueryString } from '../../lib/query.js';
import { createOutcomeRecorder } from '../../lib/http-outcome-recorder.js';
import { config } from '../../config/env.js';
import { clientConfig } from '../../config/client.js';
import { clientEndpoints } from '../../config/client-endpoints.js';

const recorder = createOutcomeRecorder('products');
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

// params: { limit, cursor, categoryId, operatorId } — all optional, per spec.
export function getProducts(params = {}) {
  const endpoint = clientEndpoints.products;
  const qs = toQueryString({
    limit: params.limit,
    cursor: params.cursor,
    category_id: params.categoryId,
    operator_id: params.operatorId,
  });

  const res = get(`${endpoint.path}${qs}`, endpoint.name, { auth: false, headers: authHeaders() });
  recorder.record(res);

  if (config.debug) {
    console.log(`[${endpoint.name}] status=${res.status} body=${res.body}`);
  }

  check(res, {
    'products: status 200': (r) => r.status === 200,
    'products: body is JSON': () => isJson(res),
  });
  return res;
}

export function getProductDetail(productCode) {
  const endpoint = clientEndpoints.productDetail(productCode);
  const res = get(endpoint.path, endpoint.name, { auth: false, headers: authHeaders() });
  recorder.record(res);

  if (config.debug) {
    console.log(`[${endpoint.name}] status=${res.status} body=${res.body}`);
  }

  check(res, {
    'product detail: status 200': (r) => r.status === 200,
    'product detail: body is JSON': () => isJson(res),
  });
  return res;
}
