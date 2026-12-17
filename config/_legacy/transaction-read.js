// config/_legacy/transaction-read.js
// Test data for the legacy v2 READ endpoints: inquiry, history, status.
// customer_number is shared with the write path (CUSTOMER_NUMBER). Everything else is
// per-endpoint and optional, so each read test only needs what it actually uses.

import { required, optional } from '../env.js';

// --- inquiry ---
// NOTE: inquiry needs a postpaid/billable product. The usual prepaid PRODUCT_ID (255) is
// rejected (5003 invalid biller product), and PLN-PASCA is closed on staging (1001). Set
// one of these to a valid inquiry product once Backend provides one; until then inquiry
// tests only exercise the error path.
const inquiryProductCode = optional('INQUIRY_PRODUCT_CODE');
const inquiryProductId = optional('INQUIRY_PRODUCT_ID');

export const inquiryReadConfig = {
  customerNumber: optional('INQUIRY_CUSTOMER_NUMBER') || optional('CUSTOMER_NUMBER'),
  productCode: inquiryProductCode,
  productId: inquiryProductId,
};

// --- history (all optional; API has its own defaults page=1, limit=10) ---
export const historyConfig = {
  page: optional('HISTORY_PAGE'),
  limit: optional('HISTORY_LIMIT'),
  status: optional('HISTORY_STATUS'),
  transactionId: optional('HISTORY_TRANSACTION_ID'),
};

// --- status (reference_id required: the test queries one known transaction) ---
export function requireStatusReferenceId() {
  return required('STATUS_REFERENCE_ID');
}
