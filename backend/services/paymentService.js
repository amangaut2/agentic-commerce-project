const axios = require('axios');
const { getOrder, markPaid } = require('./orderService');

const SYNCHRONY_URL = process.env.SYNCHRONY_URL || 'http://localhost:4000';

const PAYMENT_OPTIONS = [
  {
    method: 'CARD',
    label: 'Credit / Debit Card',
    cashback: '0%',
    emiAvailable: false,
    description: 'Pay securely with any Visa, Mastercard, or Amex card.'
  },
  {
    method: 'SYNCHRONY',
    label: 'Synchrony Financial',
    cashback: '5%',
    emiAvailable: true,
    emiStartsAt: '$10/month',
    description: 'Instant approval. 5% cashback + EMI options available.'
  }
];

function getPaymentOptions(orderId) {
  const order = getOrder(orderId);
  if (!order) throw new Error(`Order "${orderId}" not found.`);
  return {
    orderId,
    amount: order.amount,
    options: PAYMENT_OPTIONS
  };
}

async function processPayment(orderId, method) {
  const order = getOrder(orderId);
  if (!order) throw new Error(`Order "${orderId}" not found.`);
  if (order.status !== 'PAYMENT_SELECTED') {
    throw new Error(`Order must be in PAYMENT_SELECTED state before payment. Current: "${order.status}".`);
  }

  let attempt = 0;
  let lastError;

  // Retry once on failure
  while (attempt < 2) {
    try {
      const response = await axios.post(`${SYNCHRONY_URL}/synchrony/pay`, {
        orderId,
        amount: order.amount,
        merchant: order.product.merchant,
        method
      });

      const { transactionId } = response.data;
      const paid = markPaid(orderId, transactionId);

      const isSynchrony = method === 'SYNCHRONY';
      return {
        transactionId,
        status: 'SUCCESS',
        method,
        orderId,
        amount: paid.amount,
        product: paid.product,
        cashback: isSynchrony ? '5%' : '0%',
        emi: isSynchrony
      };
    } catch (err) {
      lastError = err;
      attempt++;
    }
  }

  throw new Error(`Payment failed after retry: ${lastError.message}`);
}

module.exports = { getPaymentOptions, processPayment, PAYMENT_OPTIONS };
