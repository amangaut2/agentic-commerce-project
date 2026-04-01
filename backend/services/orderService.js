const { randomUUID } = require('crypto');
const { getProductById, searchProducts } = require('./productService');

// In-memory order store
const orders = {};

// ACP order state machine
const VALID_TRANSITIONS = {
  CREATED:            ['CHECKOUT_INITIATED'],
  CHECKOUT_INITIATED: ['PAYMENT_SELECTED'],
  PAYMENT_SELECTED:   ['PAID'],
  PAID:               []
};

class OrderError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'OrderError';
    this.statusCode = statusCode;
  }
}

function transitionOrder(order, toState) {
  const allowed = VALID_TRANSITIONS[order.status] || [];
  if (!allowed.includes(toState)) {
    throw new OrderError(
      `Invalid state transition: "${order.status}" -> "${toState}". Allowed: [${allowed.join(', ') || 'none'}]`
    );
  }
  order.status = toState;
  order.updatedAt = new Date().toISOString();
}

function createOrder(productId, sessionToken) {
  const product = getProductById(productId);
  if (!product) {
    const err = new OrderError(`Product "${productId}" not found.`, 404);
    err.suggestions = searchProducts(productId.replace(/[^a-z]/gi, ' ').trim()).slice(0, 3);
    throw err;
  }

  const orderId = `ord_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const amount = parseFloat((product.price * 1.1).toFixed(2)); // price + 10% tax

  orders[orderId] = {
    orderId,
    productId: product.id,
    product,
    sessionToken,
    amount,
    status: 'CREATED',
    paymentMethod: null,
    transactionId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  transitionOrder(orders[orderId], 'CHECKOUT_INITIATED');
  return orders[orderId];
}

function getOrder(orderId) {
  return orders[orderId] || null;
}

function setPaymentMethod(orderId, method) {
  const order = getOrder(orderId);
  if (!order) throw new OrderError(`Order "${orderId}" not found.`, 404);
  transitionOrder(order, 'PAYMENT_SELECTED');
  order.paymentMethod = method;
  return order;
}

function markPaid(orderId, transactionId) {
  const order = getOrder(orderId);
  if (!order) throw new OrderError(`Order "${orderId}" not found.`, 404);
  if (order.status === 'PAID') throw new OrderError('Order already paid. Duplicate payment rejected.', 409);
  transitionOrder(order, 'PAID');
  order.transactionId = transactionId;
  return order;
}

module.exports = { createOrder, getOrder, setPaymentMethod, markPaid, OrderError };
