// tests/client/read-smoke.test.js
// Smoke: read-only mini-app client endpoints (A.1, A.2, A.5 in the spec) — "aman untuk load
// test" per spec. Needs MERCHANT_CODE + CLIENT_AUTH_TOKEN (see config/client.js); the token
// is minted by the merchant simulator and expires in 300s — mint a fresh one before running.
//
// GET /products/{product_code} only runs when SAMPLE_PRODUCT_CODE is set (optional): without
// a known product code there is no safe way to pick one without guessing the list's shape.

import { sleep } from 'k6';
import { smokeScenario } from '../../scenarios/smoke.js';
import { smokeThresholds } from '../../config/thresholds.js';
import { clientConfig } from '../../config/client.js';
import { getProducts, getProductDetail } from '../../services/client/products.service.js';
import { getTransactions } from '../../services/client/transactions.service.js';

export const options = {
  scenarios: smokeScenario,
  thresholds: smokeThresholds,
};

export default function () {
  getProducts({ limit: 10 });
  if (clientConfig.sampleProductCode) {
    getProductDetail(clientConfig.sampleProductCode);
  }
  getTransactions({ limit: 10 });
  sleep(1); // think time
}
