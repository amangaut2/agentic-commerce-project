const { randomUUID } = require('crypto');

// In-memory session store: sessionToken -> sessionContext
const sessions = {};

function startSession() {
  const sessionToken = `sess_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
  sessions[sessionToken] = {
    sessionToken,
    lastSearchQuery: null,
    lastViewedProductId: null,
    currentOrderId: null,
    selectedPaymentMethod: null,
    flowStep: 'SESSION_STARTED',
    createdAt: new Date().toISOString()
  };
  return sessions[sessionToken];
}

function getSession(sessionToken) {
  return sessions[sessionToken] || null;
}

function updateSession(sessionToken, patch) {
  if (!sessions[sessionToken]) return null;
  Object.assign(sessions[sessionToken], patch);
  return sessions[sessionToken];
}

// ACP flow step order — used for sequence enforcement
const FLOW_ORDER = [
  'SESSION_STARTED',
  'PRODUCTS_SEARCHED',
  'PRODUCT_VIEWED',
  'CHECKOUT_INITIATED',
  'PAYMENT_OPTIONS_VIEWED',
  'PAYMENT_METHOD_SELECTED',
  'PAYMENT_CONFIRMED',
  'ORDER_COMPLETE'
];

function assertFlowStep(session, requiredStep) {
  const currentIndex = FLOW_ORDER.indexOf(session.flowStep);
  const requiredIndex = FLOW_ORDER.indexOf(requiredStep);
  if (currentIndex < requiredIndex - 1) {
    const expected = FLOW_ORDER[currentIndex + 1];
    throw new FlowError(
      `Invalid flow sequence. Current step: "${session.flowStep}". Expected next: "${expected}".`
    );
  }
}

class FlowError extends Error {
  constructor(message) {
    super(message);
    this.name = 'FlowError';
    this.statusCode = 422;
  }
}

module.exports = { startSession, getSession, updateSession, assertFlowStep, FlowError };
