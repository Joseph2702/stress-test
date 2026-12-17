// config/_legacy/capacity-profile.js
// LEGACY: pure-capacity profile for the 3 POST /order request variants (by_product_code,
// by_product_id, settle_inquiry). Each variant gets its own constant arrival rate +
// duration (read from env, so the numbers are an explicit decision, not a guess).
// p95/error-rate limits are shared across all 3: this measures throughput, not per-variant SLA.

import { required, requiredPositiveInt } from '../env.js';
import { loadGenerator } from '../load-generator.js';

function requiredFraction(name) {
  const value = Number(required(name));
  if (!(value > 0 && value < 1)) {
    throw new Error(`${name} harus pecahan antara 0 dan 1 (contoh 0.01), nilai: ${__ENV[name]}`);
  }
  return value;
}

function buildVariantProfile(envPrefix) {
  return {
    ...loadGenerator,
    rate: requiredPositiveInt(`${envPrefix}_RATE`),
    duration: required(`${envPrefix}_DURATION`),
  };
}

export const capacityProfile = {
  byProductCode: buildVariantProfile('CAPACITY_BY_PRODUCT_CODE'),
  byProductId: buildVariantProfile('CAPACITY_BY_PRODUCT_ID'),
  settleInquiry: buildVariantProfile('CAPACITY_SETTLE_INQUIRY'),
  p95Ms: requiredPositiveInt('CAPACITY_P95_MS'),
  maxNotAcceptedRate: requiredFraction('CAPACITY_MAX_NOT_ACCEPTED_RATE'),
};
