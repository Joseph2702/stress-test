// config/checkout.js
// Request body for POST /checkout. Fields are not documented in the spec given to this
// project, so the operator supplies the real JSON once they are known — this codebase does
// not guess field names (Rule 4, docs/project-brief.md). Imported only by checkout tests.

import { requiredJson } from './env.js';

export const checkoutConfig = {
  payload: requiredJson('CHECKOUT_PAYLOAD_JSON'),
};
