const { Router } = require('express');
const { createOrder } = require('../services/orderService');
const { getSession, updateSession, assertFlowStep } = require('../services/tokenService');

const router = Router();

// POST /checkout/initiate
// Body: { productId, sessionToken }
router.post('/initiate', (req, res) => {
  const { productId, sessionToken } = req.body;

  if (!productId) return res.status(400).json({ error: '"productId" is required.' });
  if (!sessionToken) return res.status(400).json({ error: '"sessionToken" is required.' });

  const session = getSession(sessionToken);
  if (!session) return res.status(401).json({ error: 'Invalid or expired sessionToken.' });

  // Resolve "buy this" / context shorthand
  const resolvedProductId = productId === 'lastViewed'
    ? session.lastViewedProductId
    : productId;

  if (!resolvedProductId) {
    return res.status(400).json({ error: 'No product context found in session. Please view a product first.' });
  }

  try {
    assertFlowStep(session, 'CHECKOUT_INITIATED');
  } catch (e) {
    return res.status(e.statusCode || 422).json({ error: e.message });
  }

  try {
    const order = createOrder(resolvedProductId, sessionToken);
    updateSession(sessionToken, { currentOrderId: order.orderId, flowStep: 'CHECKOUT_INITIATED' });

    res.status(201).json({
      action: 'initiate_checkout',
      orderId: order.orderId,
      status: order.status,
      amount: order.amount,
      product: order.product,
      widget: 'CHECKOUT_MODAL'
    });
  } catch (err) {
    const status = err.statusCode || 400;
    const body = { error: err.message };
    if (err.suggestions) body.suggestions = err.suggestions;
    res.status(status).json(body);
  }
});

module.exports = router;
