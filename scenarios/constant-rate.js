// scenarios/constant-rate.js
// Constant arrival rate (open model): `rate` iterations per second for `duration`.

export function buildConstantRateScenario(name, { rate, duration, preAllocatedVUs, maxVUs, exec }) {
  return {
    [name]: {
      executor: 'constant-arrival-rate',
      rate,
      timeUnit: '1s',
      duration,
      preAllocatedVUs,
      maxVUs,
      // Omitted: k6 defaults to the file's `default` export (used by idempotency test).
      ...(exec ? { exec } : {}),
    },
  };
}
