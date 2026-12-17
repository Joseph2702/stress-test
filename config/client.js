// config/client.js
// Test data for the mini-app CLIENT API (/api/v1/mini-app/<merchant_code>/...).
// Imported only by services/client/* and services/ops/* never needs this, so
// ops-only runs (health/metrics) don't require these variables.

import { required, optional } from './env.js';

export const clientConfig = {
  // Merchant code segment in the path, e.g. "murid_wukong_demo".
  merchantCode: required('MERCHANT_CODE'),

  // Authorization: Bearer <token>. Minted by the merchant simulator (JWT mode), valid 300s.
  // Operator decision (2026-12-09): pasted by hand before each run, no in-script refresh yet.
  // Consequence: any run — including a single scenario — must finish within ~300s of the
  // token being issued, or later requests start failing with 401 for a reason unrelated
  // to the API under test. Mint a fresh token right before running.
  authToken: required('CLIENT_AUTH_TOKEN'),

  // Optional: a staging product code known in advance, for the product-detail smoke test.
  // Leave unset to skip that check (GET /products list is still exercised either way).
  sampleProductCode: optional('SAMPLE_PRODUCT_CODE'),
};
