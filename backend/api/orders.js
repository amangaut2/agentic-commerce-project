const { Router } = require('express');
const { getOrder } = require('../services/orderService');
const { getSession } = require('../services/tokenService');

const router = Router();

// GET /orders/:orderId?sessionToken=sess_xxx
router.get('/:orderId', (req, res) => {
  const { orderId } = req.params;
  const { sessionToken } = req.query;

  if (!sessionToken) return res.status(400).json({ error: '"sessionToken" is required.' });

  const session = getSession(sessionToken);
  if (!session) return res.status(401).json({ error: 'Invalid or expired sessionToken.' });

  const order = getOrder(orderId);
  if (!order) return res.status(404).json({ error: `Order "${orderId}" not found.` });

  // Ensure session owns this order
  if (order.sessionToken !== sessionToken) {
    return res.status(403).json({ error: 'Access denied. This order belongs to a different session.' });
  }

  res.json({
    action: 'get_order_details',
    orderId: order.orderId,
    status: order.status,
    amount: order.amount,
    product: order.product,
    paymentMethod: order.paymentMethod,
    transactionId: order.transactionId,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    widget: 'ORDER_DETAIL'
  });
});

module.exports = router;
