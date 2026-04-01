const { Router } = require('express');
const { getPaymentOptions, processPayment } = require('../services/paymentService');
const { setPaymentMethod, getOrder } = require('../services/orderService');
const { getSession, updateSession, assertFlowStep } = require('../services/tokenService');

const router = Router();

// GET /payment/options?orderId=ord_xxx&sessionToken=sess_xxx
router.get('/options', (req, res) => {
  const { orderId, sessionToken } = req.query;

  if (!orderId) return res.status(400).json({ error: '"orderId" is required.' });
  if (!sessionToken) return res.status(400).json({ error: '"sessionToken" is required.' });

  const session = getSession(sessionToken);
  if (!session) return res.status(401).json({ error: 'Invalid or expired sessionToken.' });

  try {
    assertFlowStep(session, 'PAYMENT_OPTIONS_VIEWED');
  } catch (e) {
    return res.status(e.statusCode || 422).json({ error: e.message });
  }

  try {
    const data = getPaymentOptions(orderId);
    updateSession(sessionToken, { flowStep: 'PAYMENT_OPTIONS_VIEWED' });
    res.json({ action: 'get_payment_options', ...data, widget: 'PAYMENT_MODAL' });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

// POST /payment/select
// Body: { orderId, method, sessionToken }
router.post('/select', (req, res) => {
  const { orderId, method, sessionToken } = req.body;

  if (!orderId) return res.status(400).json({ error: '"orderId" is required.' });
  if (!method) return res.status(400).json({ error: '"method" is required. Options: CARD, SYNCHRONY' });
  if (!sessionToken) return res.status(400).json({ error: '"sessionToken" is required.' });

  const VALID_METHODS = ['CARD', 'SYNCHRONY'];
  if (!VALID_METHODS.includes(method.toUpperCase())) {
    return res.status(400).json({ error: `Invalid method. Must be one of: ${VALID_METHODS.join(', ')}` });
  }

  const session = getSession(sessionToken);
  if (!session) return res.status(401).json({ error: 'Invalid or expired sessionToken.' });

  try {
    assertFlowStep(session, 'PAYMENT_METHOD_SELECTED');
  } catch (e) {
    return res.status(e.statusCode || 422).json({ error: e.message });
  }

  try {
    const order = setPaymentMethod(orderId, method.toUpperCase());
    updateSession(sessionToken, {
      selectedPaymentMethod: method.toUpperCase(),
      flowStep: 'PAYMENT_METHOD_SELECTED'
    });
    res.json({
      action: 'select_payment_method',
      orderId: order.orderId,
      method: order.paymentMethod,
      status: order.status,
      amount: order.amount
    });
  } catch (err) {
    res.status(err.statusCode || 400).json({ error: err.message });
  }
});

// POST /payment/pay
// Body: { orderId, sessionToken }
router.post('/pay', async (req, res) => {
  const { orderId, sessionToken } = req.body;

  if (!orderId) return res.status(400).json({ error: '"orderId" is required.' });
  if (!sessionToken) return res.status(400).json({ error: '"sessionToken" is required.' });

  const session = getSession(sessionToken);
  if (!session) return res.status(401).json({ error: 'Invalid or expired sessionToken.' });

  try {
    assertFlowStep(session, 'PAYMENT_CONFIRMED');
  } catch (e) {
    return res.status(e.statusCode || 422).json({ error: e.message });
  }

  const order = getOrder(orderId);
  if (!order) return res.status(404).json({ error: `Order "${orderId}" not found.` });

  try {
    const result = await processPayment(orderId, order.paymentMethod);
    updateSession(sessionToken, { flowStep: 'PAYMENT_CONFIRMED' });
    res.json({ action: 'confirm_payment', ...result, widget: 'SUCCESS_SCREEN' });
  } catch (err) {
    res.status(err.statusCode || 400).json({ error: err.message });
  }
});

module.exports = router;
