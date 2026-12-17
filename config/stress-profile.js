// config/stress-profile.js
// Step-up stress profile. Values come from the environment so the numbers are explicit,
// reviewable decisions (agreed with the QA Lead / Backend), not hardcoded guesses.

import { required } from './env.js';
import { loadGenerator } from './load-generator.js';

function parseRates(raw) {
  const rates = raw.split(',').map((item) => Number(item.trim()));
  if (rates.length === 0 || rates.some((r) => !Number.isInteger(r) || r <= 0)) {
    throw new Error(`STRESS_RATES harus daftar bilangan bulat > 0 dipisah koma, nilai: ${raw}`);
  }
  return rates;
}

export const stressProfile = {
  ...loadGenerator,
  // Target requests per second for each step, e.g. "5,10,20,40"
  rates: parseRates(required('STRESS_RATES')),
  rampDuration: required('STRESS_RAMP_DURATION'), // e.g. 30s
  holdDuration: required('STRESS_HOLD_DURATION'), // e.g. 1m
};
