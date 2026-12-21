// lib/http-outcome-recorder.js
// Shared boilerplate for domains classified purely by HTTP status (lib/outcome.js): one
// Counter + 3 Rates per domain, named so thresholds/Grafana can target one endpoint.
// Used by services/client/{products,transactions,inquiry}.service.js. Not used by
// services/_legacy/transaction.service.js or services/client/checkout.service.js, which
// classify by documented business response codes instead.

import { Counter, Rate } from 'k6/metrics';
import { classifyByStatus } from './outcome.js';

export function createOutcomeRecorder(domain) {
  const outcomes = new Counter(`${domain}_outcomes`);
  const serverError = new Rate(`${domain}_server_error`);
  const clientError = new Rate(`${domain}_client_error`);
  const notSuccess = new Rate(`${domain}_not_success`);

  function record(res) {
    const outcome = classifyByStatus(res);
    outcomes.add(1, { outcome, http_status: String(res.status) });
    serverError.add(outcome === 'system_error' || outcome === 'network_error');
    clientError.add(outcome === 'client_error' || outcome === 'rate_limited');
    notSuccess.add(outcome !== 'success');
    return outcome;
  }

  return {
    // Keys match the builders in config/thresholds.js (and lib/code-outcome-recorder.js),
    // so `buildHttpGuardRailThresholds(metricNames)` targets the real metrics.
    metricNames: {
      serverErrorMetric: `${domain}_server_error`,
      clientErrorMetric: `${domain}_client_error`,
      notSuccessMetric: `${domain}_not_success`,
    },
    record,
  };
}
