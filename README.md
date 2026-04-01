# Agentic Commerce Platform (ACP) v2

Production-grade backend implementing the ACP specification with token-based session flow,
multi-merchant product aggregation, checkout orchestration, and Synchrony payment simulation.

---

## Architecture

```
/backend
  server.js                  — Express entry point
  openapi.yaml               — Full OpenAPI 3.1 spec
  /api
    session.js               — POST /session/start
    products.js              — GET /products, GET /products/:id
    checkout.js              — POST /checkout/initiate
    payment.js               — GET /payment/options, POST /payment/select, POST /payment/pay
    orders.js                — GET /orders/:orderId
  /services
    tokenService.js          — Session + flow enforcement
    productService.js        — Search, ranking, similarity
    orderService.js          — Order state machine
    paymentService.js        — Synchrony integration + retry
  /tools
    toolManifest.js          — ChatGPT function-calling schemas (GET /tools)
  /middleware
    requestLogger.js
    errorHandler.js
  /data
    merchant1–5.json         — 15 products across 5 merchants

/synchrony-mock
  synchronyServer.js         — Mock payment processor (port 4000)
```

---

## Setup

```bash
cd backend && npm install
cd ../synchrony-mock && npm install
```

---

## Run

```bash
# Terminal 1
cd backend && node server.js

# Terminal 2
cd synchrony-mock && node synchronyServer.js
```

---

## ACP Flow (Strict Sequence)

```
POST /session/start
  → { sessionToken }

GET  /products?q=shirt&sessionToken=...
  → { products[] }          (smart ranking: "cheap shirt", "best shirt", "premium shirt")

GET  /products/:id?sessionToken=...
  → { product, similar[] }

POST /checkout/initiate
  body: { productId, sessionToken }
  → { orderId, status: "CHECKOUT_INITIATED", amount }

GET  /payment/options?orderId=...&sessionToken=...
  → { options: [CARD, SYNCHRONY] }

POST /payment/select
  body: { orderId, method: "SYNCHRONY", sessionToken }
  → { status: "PAYMENT_SELECTED" }

POST /payment/pay
  body: { orderId, sessionToken }
  → { transactionId, status: "SUCCESS", cashback: "5%", emi: true }

GET  /orders/:orderId?sessionToken=...
  → { full order detail }
```

---

## Tool Manifest (for ChatGPT)

```
GET /tools
```

Returns all 8 function-calling tool schemas:
`start_session`, `search_products`, `get_product_details`, `initiate_checkout`,
`get_payment_options`, `select_payment_method`, `confirm_payment`, `get_order_details`

---

## Smart Ranking

| Query keyword | Sort strategy     |
|---------------|-------------------|
| cheap / budget | price ASC        |
| best / rated   | rating DESC      |
| premium / luxury | price DESC     |

---

## Agent Intelligence Features

- `productId: "lastViewed"` in checkout → resolves from session context
- Invalid productId → returns suggestions
- Payment retry once on failure
- Duplicate payment rejected (409)
- Flow sequence enforced — out-of-order calls return 422 with guidance

---

## Example curl

```bash
# 1. Start session
curl -X POST http://localhost:3000/session/start

# 2. Search
curl "http://localhost:3000/products?q=best+shirt&sessionToken=sess_xxx"

# 3. View product
curl "http://localhost:3000/products/m2-003?sessionToken=sess_xxx"

# 4. Checkout
curl -X POST http://localhost:3000/checkout/initiate \
  -H "Content-Type: application/json" \
  -d '{"productId":"m2-003","sessionToken":"sess_xxx"}'

# 5. Payment options
curl "http://localhost:3000/payment/options?orderId=ord_xxx&sessionToken=sess_xxx"

# 6. Select method
curl -X POST http://localhost:3000/payment/select \
  -H "Content-Type: application/json" \
  -d '{"orderId":"ord_xxx","method":"SYNCHRONY","sessionToken":"sess_xxx"}'

# 7. Pay
curl -X POST http://localhost:3000/payment/pay \
  -H "Content-Type: application/json" \
  -d '{"orderId":"ord_xxx","sessionToken":"sess_xxx"}'

# 8. Order details
curl "http://localhost:3000/orders/ord_xxx?sessionToken=sess_xxx"
```
