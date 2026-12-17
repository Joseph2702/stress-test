// config/endpoints.js
// Single registry of API endpoints. The base URL is configured once (BASE_URL in env);
// only the paths live here. `name` is the k6 `name` tag: it groups metrics per logical
// endpoint, so thresholds and dashboards can be split per endpoint.
//
// To add an endpoint: add it here (from the API spec), then create a service function
// in services/<domain>.service.js. No other file needs to know the path.

export const endpoints = {
  // v2 of "create transaction". BASE_URL must include the /order prefix (verified
  // empirically: https://<domain>/order/api/v2/transaction/request). Needs an API key
  // header (x-api-key) — confirmed empirically via a 2003 "invalid api key" response
  // when it's missing; this does NOT match the "no auth, IP whitelist only" note we were
  // given, so trust this verified behavior over that note.
  transactionRequest: {
    path: '/api/v2/transaction/request',
    name: 'POST_transaction_request_v2',
  },

  // Quote / bill inquiry. Returns data.inquiry_code (used as inquiry_no on a later
  // transaction/request). POST but read-ish (no transaction created). Reaches the supplier.
  // Verified: path resolves (business responses 5003/1001/404, not gateway "Route Not Found").
  transactionInquiry: {
    path: '/api/v2/transaction/inquiry',
    name: 'POST_transaction_inquiry_v2',
  },

  // Transaction list, paginated + optional filters. GET, read-only (our DB, not the supplier).
  // Verified working: 200, real paginated rows.
  transactionHistory: {
    path: '/api/v2/transaction/history',
    name: 'GET_transaction_history_v2',
  },

  // Single-transaction status by reference_id. GET, read-only. Verified: path resolves
  // (code 3000 "transaction not found" for a missing ref_id — a business 404, not a gateway one)
  // and returns 200 with a real reference_id.
  transactionStatus: {
    path: '/api/v2/transaction/status',
    name: 'GET_transaction_status_v2',
  },
};
