// config/breakpoint-profile.js
// Breakpoint profile: a single steady ramp until a limit is crossed; the test aborts there.

import { required, requiredPositiveInt } from './env.js';
import { loadGenerator } from './load-generator.js';

function requiredFraction(name) {
  const value = Number(required(name));
  if (!(value > 0 && value < 1)) {
    throw new Error(`${name} harus pecahan antara 0 dan 1 (contoh 0.05), nilai: ${__ENV[name]}`);
  }
  return value;
}

export const breakpointProfile = {
  ...loadGenerator,
  maxRate: requiredPositiveInt('BREAKPOINT_MAX_RATE'), // ceiling of the ramp (rps)
  duration: required('BREAKPOINT_DURATION'), // time to ramp from 0 to maxRate
  // Abort conditions: the first one crossed ends the test.
  p95Ms: requiredPositiveInt('BREAKPOINT_P95_MS'),
  maxNotAcceptedRate: requiredFraction('BREAKPOINT_MAX_NOT_ACCEPTED_RATE'),
};
