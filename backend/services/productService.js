const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '../data');
const allProducts = [];

for (let i = 1; i <= 5; i++) {
  const raw = JSON.parse(fs.readFileSync(path.join(dataDir, `merchant${i}.json`), 'utf-8'));
  allProducts.push(...raw);
}

// Smart ranking modifiers
const SORT_STRATEGIES = {
  cheap:   (a, b) => a.price - b.price,
  budget:  (a, b) => a.price - b.price,
  best:    (a, b) => b.rating - a.rating,
  rated:   (a, b) => b.rating - a.rating,
  premium: (a, b) => b.price - a.price,
  luxury:  (a, b) => b.price - a.price
};

function detectSortStrategy(query) {
  const q = query.toLowerCase();
  for (const [keyword, fn] of Object.entries(SORT_STRATEGIES)) {
    if (q.includes(keyword)) return fn;
  }
  return null; // default: relevance
}

function searchProducts(query) {
  const q = query.toLowerCase();
  const keywords = q.split(/\s+/).filter(w => !Object.keys(SORT_STRATEGIES).includes(w));

  let results = allProducts.filter(p =>
    keywords.some(k => p.name.toLowerCase().includes(k) || p.merchant.toLowerCase().includes(k))
  );

  if (results.length === 0) {
    // Fallback: return all products sorted by rating
    results = [...allProducts];
  }

  const sortFn = detectSortStrategy(query);
  if (sortFn) results.sort(sortFn);

  // Always attach a recommended flag to the top-rated result
  const topRatedId = [...results].sort((a, b) => b.rating - a.rating)[0]?.id;
  return results.map(p => ({ ...p, recommended: p.id === topRatedId }));
}

function getProductById(id) {
  return allProducts.find(p => p.id === id) || null;
}

function getSimilarProducts(productId) {
  const product = getProductById(productId);
  if (!product) return [];
  return allProducts
    .filter(p => p.id !== productId && p.merchant !== product.merchant)
    .sort((a, b) => Math.abs(a.price - product.price) - Math.abs(b.price - product.price))
    .slice(0, 4);
}

function getAutoPickProduct(query) {
  const results = searchProducts(query);
  return results.sort((a, b) => b.rating - a.rating)[0] || null;
}

module.exports = { searchProducts, getProductById, getSimilarProducts, getAutoPickProduct };
