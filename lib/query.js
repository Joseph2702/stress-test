// lib/query.js
// Builds a query string from a plain object, skipping undefined/null/empty values.
// Not using URLSearchParams: it is not available as a global in this k6 runtime (verified
// against k6 v2.3.0 — see docs/project-brief.md Rule 6, "do not assume Node.js compatibility").

export function toQueryString(params = {}) {
  const parts = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}
