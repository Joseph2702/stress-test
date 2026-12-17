// config/_legacy/transaction.js
// LEGACY: test data for POST /api/v2/transaction/request. See services/_legacy/transaction.service.js.

import { required, optional } from '../env.js';

// Exactly one of PRODUCT_CODE / PRODUCT_ID, never both (sending both is a documented
// business error, code 2001).
const productCode = optional('PRODUCT_CODE');
const productId = optional('PRODUCT_ID');
if (!productCode && !productId) {
  throw new Error('Isi salah satu: PRODUCT_CODE atau PRODUCT_ID (lihat .env.example).');
}
if (productCode && productId) {
  throw new Error('Isi PRODUCT_CODE ATAU PRODUCT_ID, jangan keduanya (keduanya sekaligus trigger error bisnis).');
}

export const transactionConfig = {
  // Test customer number (string: keep leading zeros)
  customerNumber: required('CUSTOMER_NUMBER'),
  productCode, // '' if PRODUCT_ID is used instead
  productId, // '' if PRODUCT_CODE is used instead
  // reference_id = prefix + random UUID, unique per transaction
  referencePrefix: optional('REFERENCE_PREFIX', 'TEsTAZ'),
  // Set only if the API expects an idempotency header (not confirmed for v2).
  idempotencyHeader: optional('IDEMPOTENCY_HEADER'),
};
