require('dotenv').config();
const express = require('express');
const cors = require('cors');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const tools = require('./tools/toolManifest');

const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

// ACP API Routes
app.use('/session',  require('./api/session'));
app.use('/products', require('./api/products'));
app.use('/checkout', require('./api/checkout'));
app.use('/payment',  require('./api/payment'));
app.use('/orders',   require('./api/orders'));

// Tool manifest endpoint — consumed by AI clients
app.get('/tools', (req, res) => {
  res.json({ tools });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'ACP Backend', version: '2.0.0' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.url}` });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`[ACP Backend v2] http://localhost:${PORT}`);
  console.log(`[Tools Manifest] http://localhost:${PORT}/tools`);
});
