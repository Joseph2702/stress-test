// config/inquiry.js
// Request body for POST /inquiry. Fields are not documented in the spec given to this
// project, so the operator supplies the real JSON once they are known — this codebase does
// not guess field names (Rule 4, docs/project-brief.md). Imported only by inquiry tests.

import { requiredJson } from './env.js';

export const inquiryConfig = {
  payload: requiredJson('INQUIRY_PAYLOAD_JSON'),
};
