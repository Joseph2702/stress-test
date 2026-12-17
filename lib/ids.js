// lib/ids.js
// Unique identifiers, using the WebCrypto API built into the k6 runtime.

export function newReferenceId(prefix) {
  return `${prefix}${crypto.randomUUID()}`;
}

export function newIdempotencyKey() {
  return crypto.randomUUID();
}

// Readable, collision-free reference_id: timestamp + VU + iteration. Unique within one run
// (and across runs, since the timestamp moves forward) without needing a random UUID —
// useful when cross-referencing a specific request in logs/reports by its reference_id.
export function newCapacityReferenceId(prefix) {
  return `${prefix}${Date.now()}-${__VU}-${__ITER}`;
}
