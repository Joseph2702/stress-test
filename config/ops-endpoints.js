// config/ops-endpoints.js
// Operational endpoints: no auth, no merchant prefix. Standalone on purpose (no import of
// config/client.js) so ops-only runs never require MERCHANT_CODE / CLIENT_AUTH_TOKEN.

export const opsEndpoints = {
  liveness: { path: '/api/health/liveness', name: 'GET_health_liveness' },
  readiness: { path: '/api/health/readiness', name: 'GET_health_readiness' },
  metrics: { path: '/api/metrics', name: 'GET_metrics' },
};
