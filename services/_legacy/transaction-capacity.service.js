// services/_legacy/transaction-capacity.service.js
// LEGACY: POST /api/v2/transaction/request (deployed at /order, see config/_legacy/endpoints.js).
// Needs the API key header (API_KEY_HEADER/API_KEY, added by lib/http-client.js) AND the
// IP whitelist (connect Pritunl before running).
//
// PURE CAPACITY measurement: all 3 request variants below are designed to SUCCEED
// (code 200, data.status PENDING/SUCCESS). This is NOT a negative/business-rule suite —
// see config/_legacy/response-codes.js for the full code catalog if one is ever built.
//
// Contract: HTTP status is always 200 regardless of outcome; the real result is in the
// body: success = code === 200 && data.status in ['PENDING', 'SUCCESS'].

import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import { post } from '../../lib/http-client.js';
import { newCapacityReferenceId } from '../../lib/ids.js';
import { config, optional, requireConfirmation } from '../../config/env.js';
import { endpoints } from '../../config/_legacy/endpoints.js';
import { RESPONSE_CODE_MEANINGS, SUCCESS_CODE, SUCCESS_STATUSES } from '../../config/_legacy/response-codes.js';

// This test creates REAL orders and consumes test balance: explicit opt-in on the command
// line, evaluated at import time so no test can skip it (same guard as transaction.service.js).
requireConfirmation('STRESS_CONFIRM');

const endpoint = endpoints.transactionRequest;
const PLACEHOLDER_PATTERN = /^<.*>$/;
// Not shared with config/_legacy/transaction.js on purpose: that file also requires
// CUSTOMER_NUMBER/PRODUCT_CODE, which this data-driven capacity test does not use.
const REFERENCE_PREFIX = optional('REFERENCE_PREFIX', 'TEsTAZ');

// Count of every response `code` seen, tagged with its meaning — the summary report can
// break down (200 vs 2001 vs 3003 vs ...) straight from this metric.
const responseCodeBreakdown = new Counter('order_response_code_breakdown');
// Anything that is NOT a clean success. In a capacity run this should stay at ~0; a
// non-zero rate means the load is hitting business errors, not testing real capacity.
const orderNotAccepted = new Rate('order_not_accepted');

function parseBody(res) {
  try {
    return res.json();
  } catch (e) {
    return null;
  }
}

function record(res) {
  const body = parseBody(res);
  const code = body && body.code !== undefined ? Number(body.code) : null;
  const meaning = code !== null ? RESPONSE_CODE_MEANINGS[code] || 'unmapped_code' : 'unparseable_body';
  const success =
    code === SUCCESS_CODE && body && body.data && SUCCESS_STATUSES.includes(body.data.status);

  if (config.debug) {
    console.log(`[${endpoint.name}] http=${res.status} code=${code} meaning=${meaning}`);
  }

  responseCodeBreakdown.add(1, { code: code !== null ? String(code) : 'none', meaning });
  orderNotAccepted.add(!success);

  return { body, code, success };
}

// Picks one row from the SharedArray, spread deterministically across VUs/iterations.
function pickRow(dataset) {
  if (dataset.length === 0) {
    throw new Error('Dataset kosong: isi file data di data/_legacy/ sebelum menjalankan test ini.');
  }
  return dataset[(__VU * 1000 + __ITER) % dataset.length];
}

// customer_number is optional on the row: some products (e.g. game top-up) don't need it.
function buildPayload(variant, row) {
  const referenceId = newCapacityReferenceId(REFERENCE_PREFIX);
  const payload = { reference_id: referenceId };
  if (row.customer_number) payload.customer_number = row.customer_number;

  if (variant === 'by_product_code') {
    payload.product_code = row.product_code;
  } else if (variant === 'by_product_id') {
    payload.product_id = row.product_id;
  } else if (variant === 'settle_inquiry') {
    payload.inquiry_no = row.inquiry_no;
    payload.product_code = row.product_code;
  } else {
    throw new Error(`Unknown transaction variant: ${variant}`);
  }

  return { referenceId, payload };
}

export function createOrderForCapacity(variant, dataset) {
  const row = pickRow(dataset);
  const { referenceId, payload } = buildPayload(variant, row);

  const res = post(endpoint.path, payload, `${endpoint.name}_${variant}`, {});
  const { body, success } = record(res);

  const accepted = check(res, {
    [`${variant}: code 200 + status PENDING/SUCCESS`]: () => success,
  });

  if (accepted) {
    const data = body.data || {};
    check(data, {
      [`${variant}: reference_id echoed`]: (d) => d.reference_id === referenceId,
    });
  }

  return res;
}

// Called once from setup(), before any VU starts. Warns (does not throw) about dummy data
// that is likely to turn a capacity run into a business-error run.
export function validateDataset(variant, dataset) {
  const warnings = [];

  if (dataset.length === 0) {
    warnings.push(`[${variant}] dataset kosong — tidak ada baris data untuk dikirim.`);
    warnings.forEach((w) => console.warn(w));
    return warnings;
  }

  const seenInquiryNo = new Set();

  dataset.forEach((row, i) => {
    const hasPlaceholder = (value) => typeof value === 'string' && PLACEHOLDER_PATTERN.test(value.trim());

    if (variant === 'by_product_code') {
      if (!row.product_code || hasPlaceholder(row.product_code)) {
        warnings.push(`[${variant}] baris #${i}: product_code belum diisi (masih placeholder) -> akan trigger code 2001.`);
      }
    }

    if (variant === 'by_product_id') {
      if (!row.product_id || hasPlaceholder(row.product_id)) {
        warnings.push(`[${variant}] baris #${i}: product_id belum diisi (masih placeholder) -> akan trigger code 2001.`);
      }
      if (row.product_code) {
        warnings.push(`[${variant}] baris #${i}: product_id DAN product_code sama-sama diisi — spec bilang pakai salah satu saja -> bisa trigger code 2001.`);
      }
    }

    if (variant === 'settle_inquiry') {
      if (!row.inquiry_no || hasPlaceholder(row.inquiry_no)) {
        warnings.push(`[${variant}] baris #${i}: inquiry_no belum diisi (masih placeholder) -> akan trigger code 2001.`);
      } else if (seenInquiryNo.has(row.inquiry_no)) {
        warnings.push(`[${variant}] baris #${i}: inquiry_no "${row.inquiry_no}" duplikat di dataset — inquiry_no biasanya sekali-pakai/expire, baris kedua kemungkinan gagal dengan code 2007/2013.`);
      }
      seenInquiryNo.add(row.inquiry_no);
      if (!row.product_code || hasPlaceholder(row.product_code)) {
        warnings.push(`[${variant}] baris #${i}: product_code belum diisi (masih placeholder) -> akan trigger code 2001.`);
      }
    }
  });

  warnings.forEach((w) => console.warn(w));
  return warnings;
}
