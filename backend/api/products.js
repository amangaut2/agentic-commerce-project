const { Router } = require('express');
const { searchProducts, getProductById, getSimilarProducts } = require('../services/productService');
const { getSession, updateSession, assertFlowStep } = require('../services/tokenService');

const router = Router();

// GET /products?q=shirt&sessionToken=sess_xxx
router.get('/', (req, res) => {
  const { q, sessionToken } = req.query;

  if (!q) return res.status(400).json({ error: 'Query parameter "q" is required.' });

  const session = sessionToken ? getSession(sessionToken) : null;
  if (sessionToken && !session) {
    return res.status(401).json({ error: 'Invalid or expired sessionToken.' });
  }

  if (session) {
    try { assertFlowStep(session, 'PRODUCTS_SEARCHED'); } catch (e) {
      return res.status(e.statusCode || 422).json({ error: e.message });
    }
  }

  const products = searchProducts(q);

  if (session) {
    updateSession(sessionToken, { lastSearchQuery: q, flowStep: 'PRODUCTS_SEARCHED' });
  }

  res.json({
    action: 'search_products',
    query: q,
    count: products.length,
    products,
    widget: 'PRODUCT_GRID'
  });
});

// GET /products/:id?sessionToken=sess_xxx
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const { sessionToken } = req.query;

  const product = getProductById(id);
  if (!product) {
    const suggestions = searchProducts(id.replace(/[^a-z]/gi, ' ').trim()).slice(0, 3);
    return res.status(404).json({
      error: `Product "${id}" not found.`,
      suggestions
    });
  }

  const session = sessionToken ? getSession(sessionToken) : null;
  if (sessionToken && !session) {
    return res.status(401).json({ error: 'Invalid or expired sessionToken.' });
  }

  if (session) {
    try { assertFlowStep(session, 'PRODUCT_VIEWED'); } catch (e) {
      return res.status(e.statusCode || 422).json({ error: e.message });
    }
    updateSession(sessionToken, { lastViewedProductId: id, flowStep: 'PRODUCT_VIEWED' });
  }

  const similar = getSimilarProducts(id);

  res.json({
    action: 'get_product_details',
    product,
    similar,
    widget: 'PRODUCT_DETAIL'
  });
});

module.exports = router;
