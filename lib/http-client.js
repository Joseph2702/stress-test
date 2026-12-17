// lib/http-client.js
// Pembungkus k6/http: base URL, header API key, timeout, dan tag `name`
// ada di satu tempat. Tag `name` menggabungkan metrics per endpoint logis
// (penting kalau URL berisi ID yang berubah-ubah).

import http from 'k6/http';
import { config } from '../config/env.js';

function buildParams({ name, auth = true, expectedStatuses, headers: extraHeaders = {} }) {
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };

  if (auth && config.apiKey && config.apiKeyHeader) {
    headers[config.apiKeyHeader] = config.apiKey;
  }

  const params = {
    headers,
    tags: { name },
    timeout: config.requestTimeout,
  };

  // Untuk negative test: status ini TIDAK dihitung sebagai http_req_failed
  if (expectedStatuses) {
    params.responseCallback = http.expectedStatuses(...expectedStatuses);
  }
  return params;
}

export function get(path, name, options = {}) {
  return http.get(`${config.baseUrl}${path}`, buildParams({ name, ...options }));
}

// Sends `count` identical POST requests at the same time (http.batch).
// Set `batch` and `batchPerHost` in the test options to >= count, otherwise k6 throttles them.
export function postParallel(path, body, name, count, options = {}) {
  const request = [
    'POST',
    `${config.baseUrl}${path}`,
    JSON.stringify(body),
    buildParams({ name, ...options }),
  ];
  return http.batch(Array.from({ length: count }, () => request));
}

export function post(path, body, name, options = {}) {
  return http.post(
    `${config.baseUrl}${path}`,
    JSON.stringify(body),
    buildParams({ name, ...options })
  );
}