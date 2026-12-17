// config/load-generator.js
// VU pool for arrival-rate (open-model) executors. Domain-neutral: whether a test is safe
// to run (read-only vs writes real data) is a decision for the service that calls the API,
// not for this load-shape config — see services/_legacy/transaction.service.js and
// services/client/checkout.service.js for the `requireConfirmation` guards on write paths.

import { requiredPositiveInt } from './env.js';

export const loadGenerator = {
  // VU pool for open-model (arrival-rate) executors. If maxVUs is too low, k6 reports
  // dropped_iterations: that is a load-generator limit, not an API result.
  preAllocatedVUs: requiredPositiveInt('STRESS_PRE_ALLOCATED_VUS'),
  maxVUs: requiredPositiveInt('STRESS_MAX_VUS'),
};
