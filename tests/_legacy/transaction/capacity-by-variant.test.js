// tests/_legacy/transaction/capacity-by-variant.test.js
// LEGACY (PPOB v2) — POST /api/v2/transaction/request, deployed at /order in staging.
// Needs the API key header (API_KEY_HEADER/API_KEY) and the IP whitelist. Connect Pritunl
// manually before running.
//
// PURE CAPACITY test: measures sustained throughput while every request is designed to
// SUCCEED (code 200, data.status PENDING/SUCCESS). This is NOT a negative/business-rule
// test — see config/_legacy/response-codes.js for the full code catalog if that's needed.
//
// Three scenarios run at the same time, one per request body variant (see data/_legacy/):
//   by_product_code : { customer_number?, product_code, reference_id }
//   by_product_id    : { customer_number?, product_id, reference_id }   (legacy; mutually exclusive with product_code)
//   settle_inquiry   : { customer_number?, inquiry_no, product_code, reference_id }
//
// Test data is NEVER hardcoded here — each variant reads its rows from a JSON file in
// data/_legacy/ via SharedArray. Edit those files (not this one) to point at real staging
// product codes / product ids / inquiry numbers.
//
// Requires STRESS_CONFIRM=yes (creates real staging transactions, consumes test balance).

import { SharedArray } from 'k6/data';
import { buildConstantRateScenario } from '../../../scenarios/constant-rate.js';
import { capacityProfile } from '../../../config/_legacy/capacity-profile.js';
import { buildCapacityThresholds } from '../../../config/thresholds.js';
import {
  createOrderForCapacity,
  validateDataset,
} from '../../../services/_legacy/transaction-capacity.service.js';

const byProductCodeData = new SharedArray('by_product_code', function () {
  return JSON.parse(open('../../../data/_legacy/transaction-by-product-code.json'));
});
const byProductIdData = new SharedArray('by_product_id', function () {
  return JSON.parse(open('../../../data/_legacy/transaction-by-product-id.json'));
});
const settleInquiryData = new SharedArray('settle_inquiry', function () {
  return JSON.parse(open('../../../data/_legacy/transaction-settle-inquiry.json'));
});

export const options = {
  scenarios: {
    ...buildConstantRateScenario('by_product_code', { ...capacityProfile.byProductCode, exec: 'byProductCode' }),
    ...buildConstantRateScenario('by_product_id', { ...capacityProfile.byProductId, exec: 'byProductId' }),
    ...buildConstantRateScenario('settle_inquiry', { ...capacityProfile.settleInquiry, exec: 'settleInquiry' }),
  },
  thresholds: buildCapacityThresholds(capacityProfile),
};

// Runs once before any VU starts; warns (does not block) about dummy data that would turn
// this capacity run into a business-error run instead (see rule 6 of the original spec).
export function setup() {
  validateDataset('by_product_code', byProductCodeData);
  validateDataset('by_product_id', byProductIdData);
  validateDataset('settle_inquiry', settleInquiryData);
}

export function byProductCode() {
  createOrderForCapacity('by_product_code', byProductCodeData);
}

export function byProductId() {
  createOrderForCapacity('by_product_id', byProductIdData);
}

export function settleInquiry() {
  createOrderForCapacity('settle_inquiry', settleInquiryData);
}
