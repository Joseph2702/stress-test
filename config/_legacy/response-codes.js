// config/_legacy/response-codes.js
// LEGACY: full catalog of business response codes for POST /api/v2/transaction/request
// (the `code` field in the body). HTTP status is always 200 and does NOT reflect the
// business outcome — only `code` (and `data.status` on success) do.
// Source: sample success/failure responses supplied by the team (not guessed).

export const SUCCESS_CODE = 200;
export const SUCCESS_STATUSES = ['PENDING', 'SUCCESS'];

// code -> short meaning, used only to label the per-code breakdown metric/logs.
export const RESPONSE_CODE_MEANINGS = {
  200: 'success',
  1000: 'invalid_customer_number_format',
  1001: 'product_temporary_closed',
  1002: 'insufficient_balance',
  1004: 'customer_number_blocked',
  1006: 'product_out_of_stock',
  2001: 'missing_mandatory_parameters',
  2003: 'invalid_api_key',
  2007: 'invalid_inquiry',
  2008: 'provider_cut_off',
  2013: 'inquiry_expired',
  2015: 'user_inactive',
  3000: 'transaction_not_found',
  3003: 'duplicate_transaction',
  5002: 'supplier_rejected_customer_number',
  5003: 'invalid_biller_product',
  5004: 'unknown_server_error',
  429: 'rate_limited',
  503: 'wallet_service_unavailable',
};
