require('dotenv').config();
const express = require('express');
const { randomUUID } = require('crypto');

const app = express();
app.use(express.json());

// POST /synchrony/pay
app.post('/synchrony/pay', async (req, res) => {
  const { orderId, amount, merchant, method } = req.body;

  if (!orderId || !amount) {
    return res.status(400).json({ status: 'FAILED', error: 'Missing orderId or amount.' });
  }

  // Simulate processing delay 1–2s
  await new Promise(r => setTimeout(r, 1000 + Math.random() * 1000));

  const transactionId = `txn_${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`;

  console.log(`[Synchrony] APPROVED | orderId=${orderId} | txn=${transactionId} | method=${method || 'CARD'} | amount=$${amount}`);

  res.json({ status: 'APPROVED', transactionId });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Synchrony Mock', version: '2.0.0' });
});

app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));

const PORT = process.env.SYNCHRONY_PORT || 4000;
app.listen(PORT, () => {
  console.log(`[Synchrony Mock] http://localhost:${PORT}`);
});
