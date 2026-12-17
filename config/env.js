// config/env.js
// Satu-satunya tempat yang boleh membaca __ENV. File lain mengimpor `config`.
// Dijalankan di init context: kalau ada env wajib yang kosong, k6 langsung berhenti.

// Placeholders look like <ISI_MANUAL_...>. They must be replaced by hand before running.
function assertNotPlaceholder(name, value) {
  if (/^<.*>$/.test(value.trim())) {
    throw new Error(`Environment variable ${name} masih placeholder (${value}). Ganti manual di file .env.<nama>.`);
  }
}

export function required(name) {
  const value = __ENV[name];
  if (!value) {
    throw new Error(`Environment variable ${name} wajib diisi (lihat .env.example)`);
  }
  assertNotPlaceholder(name, value);
  return value;
}

export function optional(name, fallback = '') {
  const value = __ENV[name];
  if (!value) return fallback;
  assertNotPlaceholder(name, value);
  return value;
}

export function requiredPositiveInt(name) {
  const value = Number(required(name));
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Environment variable ${name} harus bilangan bulat > 0, nilai: ${__ENV[name]}`);
  }
  return value;
}

// For request bodies whose fields are not hardcoded in this project (not yet documented in
// the API spec): the operator supplies the real JSON once the fields are known, instead of
// this codebase guessing field names.
export function requiredJson(name) {
  const raw = required(name);
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(`Environment variable ${name} harus JSON valid, nilai: ${raw}`);
  }
}

// Opt-in guard untuk test yang menulis data nyata (membuat order / memotong saldo).
// Nilainya sengaja dikirim lewat command line, bukan disimpan di file .env.
export function requireConfirmation(name) {
  if (__ENV[name] !== 'yes') {
    throw new Error(`Test ini membuat data nyata. Jalankan dengan ${name}=yes untuk konfirmasi.`);
  }
}

export const config = {
  // Tanpa trailing slash supaya `${baseUrl}${path}` selalu rapi
  baseUrl: required('BASE_URL').replace(/\/+$/, ''),

  // API key dikirim lewat header. Nama header dan isinya ditentukan API spec.
  apiKeyHeader: optional('API_KEY_HEADER'),
  apiKey: optional('API_KEY'),

  requestTimeout: __ENV.REQUEST_TIMEOUT || '10s',
  debug: __ENV.DEBUG === '1',
};