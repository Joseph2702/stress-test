// services/_legacy/transaction-read.service.js
// LEGACY v2 READ endpoints: inquiry (quote), history (list), status (by reference_id).
// All classified by body `code` (HTTP status is only a tag). Success = code 200.
//
// No requireConfirmation guard: none of these create a transaction or consume balance.
// (inquiry does reach the supplier for a quote, but writes nothing.) This matches the
// read-domain convention — only write paths self-guard (see transaction.service.js).
//
// The x-api-key header is injected automatically by lib/http-client.js from API_KEY /
// API_KEY_HEADER, same as the write path — these endpoints need no extra auth handling.

import { check } from 'k6';
import { get, post } from '../../lib/http-client.js';
import { toQueryString } from '../../lib/query.js';
import { config } from '../../config/env.js';
import { endpoints } from '../../config/_legacy/endpoints.js';
import { createCodeRecorder } from '../../lib/code-outcome-recorder.js';
import { inquiryReadConfig, historyConfig } from '../../config/_legacy/transaction-read.js';

const inquiryRecorder = createCodeRecorder('inquiry');
const historyRecorder = createCodeRecorder('history');
const statusRecorder = createCodeRecorder('status');

export const inquiryMetrics = inquiryRecorder.metricNames;
export const historyMetrics = historyRecorder.metricNames;
export const statusMetrics = statusRecorder.metricNames;

// --- POST /api/v2/transaction/inquiry ---
export function postInquiry() {
  const endpoint = endpoints.transactionInquiry;
  const payload = { customer_number: inquiryReadConfig.customerNumber };
  // Exactly one of product_id / product_code (spec: "exactly one of").
  if (inquiryReadConfig.productId) {
    payload.product_id = Number(inquiryReadConfig.productId);
  } else if (inquiryReadConfig.productCode) {
    payload.product_code = inquiryReadConfig.productCode;
  }

  const res = post(endpoint.path, payload, endpoint.name, {});
  const { body, success } = inquiryRecorder.record(res, config.debug);

  const accepted = check(res, {
    'inquiry: success (code 200)': () => success,
  });
  if (accepted) {
    const data = body.data || {};
    check(data, {
      'inquiry: has inquiry_code': (d) => typeof d.inquiry_code === 'string' && d.inquiry_code !== '',
      'inquiry: has total_amount': (d) => d.total_amount !== undefined,
    });
  }
  return res;
}

// --- GET /api/v2/transaction/history ---
export function getHistory() {
  const endpoint = endpoints.transactionHistory;
  const query = toQueryString({
    page: historyConfig.page,
    limit: historyConfig.limit,
    status: historyConfig.status,
    transaction_id: historyConfig.transactionId,
  });

  const res = get(`${endpoint.path}${query}`, endpoint.name, {});
  const { body, success } = historyRecorder.record(res, config.debug);

  const accepted = check(res, {
    'history: success (code 200)': () => success,
  });
  if (accepted) {
    const data = body.data || {};
    check(data, {
      'history: has pagination': (d) => d.pagination !== undefined,
      'history: rows is array': (d) => Array.isArray(d.rows),
    });
  }
  return res;
}

// --- GET /api/v2/transaction/status?reference_id=... ---
export function getStatus(referenceId) {
  const endpoint = endpoints.transactionStatus;
  const query = toQueryString({ reference_id: referenceId });

  const res = get(`${endpoint.path}${query}`, endpoint.name, {});
  const { body, success } = statusRecorder.record(res, config.debug);

  const accepted = check(res, {
    'status: success (code 200)': () => success,
  });
  if (accepted) {
    const data = body.data || {};
    check(data, {
      'status: reference_id echoed': (d) => d.reference_id === referenceId,
      'status: has transaction_id': (d) => typeof d.transaction_id === 'string' && d.transaction_id !== '',
      'status: has status': (d) => typeof d.status === 'string' && d.status !== '',
    });
  }
  return res;
}
