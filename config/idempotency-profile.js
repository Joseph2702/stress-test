// config/idempotency-profile.js
// Concurrent-duplicate test: each iteration fires N identical requests (same key + body) at once.

import { required, requiredPositiveInt } from './env.js';
import { loadGenerator } from './load-generator.js';

const parallel = requiredPositiveInt('IDEMPOTENCY_PARALLEL');
if (parallel < 2) {
  throw new Error('IDEMPOTENCY_PARALLEL harus >= 2 (butuh minimal 2 request duplikat)');
}

export const idempotencyProfile = {
  ...loadGenerator,
  rate: requiredPositiveInt('IDEMPOTENCY_RATE'), // iterations per second (each = N requests)
  duration: required('IDEMPOTENCY_DURATION'),
  parallel, // identical requests per iteration
};
