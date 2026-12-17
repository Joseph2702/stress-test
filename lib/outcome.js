// lib/outcome.js
// Generic HTTP-status-based outcome classification, for domains whose business error codes
// are not documented yet (products, transactions, inquiry). Replace with a body.code-based
// classification once the API's error codes are documented — see
// services/_legacy/transaction.service.js for that pattern.

export function classifyByStatus(res) {
  if (res.status === 0) return 'network_error';
  if (res.status === 429) return 'rate_limited';
  if (res.status >= 500) return 'system_error';
  if (res.status >= 200 && res.status < 300) return 'success';
  if (res.status >= 400) return 'client_error';
  return 'unknown';
}
