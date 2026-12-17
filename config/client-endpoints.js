// config/client-endpoints.js
// Mini-app CLIENT API registry: /api/v1/mini-app/<merchant_code>/...
// BASE_URL must be the bare domain (NO /api/... prefix) — the prefix lives here, not in BASE_URL.
//
// The ADMIN API (/api/v1/admin/mini-app) is intentionally NOT registered anywhere in this
// project: per spec it is QA-functional only and must never be load tested.
//
// To add an endpoint: add it here (from the API spec), then add a service function in
// services/client/<domain>.service.js. No other file needs to know the path.

import { clientConfig } from './client.js';

const PREFIX = `/api/v1/mini-app/${clientConfig.merchantCode}`;

export const clientEndpoints = {
  products: { path: `${PREFIX}/products`, name: 'GET_products' },
  productDetail: (productCode) => ({
    path: `${PREFIX}/products/${productCode}`,
    name: 'GET_product_detail',
  }),
  // POST /inquiry and /checkout: payload fields are not documented in the spec given to this
  // project yet, so only the path is registered here (services/client/*.service.js take the
  // body as a plain argument rather than guessing field names — see Rule 4, project-brief.md).
  inquiry: { path: `${PREFIX}/inquiry`, name: 'POST_inquiry' },
  checkout: { path: `${PREFIX}/checkout`, name: 'POST_checkout' },
  transactions: { path: `${PREFIX}/transactions`, name: 'GET_transactions' },
  transactionDetail: (transactionId) => ({
    path: `${PREFIX}/transactions/${transactionId}`,
    name: 'GET_transaction_detail',
  }),
  // POST /session: authcode -> token exchange. Not implemented — this project runs in JWT
  // mode, where the token comes from the merchant simulator, not from this endpoint.
};
