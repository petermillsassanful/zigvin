const fs = require('fs');
const path = require('path');
const vm = require('vm');

function extractProductsFromFile(productsFilePath) {
  const resolved = productsFilePath || path.resolve(__dirname, '..', '..', 'js', 'data', 'products.js');
  const source = fs.readFileSync(resolved, 'utf8');

  // Strip ESM export statements so the browser module evaluates cleanly in vm
  const sanitized = source
    .replace(/^\s*export\s+\{[\s\S]*?\};\s*$/gm, '')
    .replace(/^\s*export\s+default\s+.*?;\s*$/gm, '');

  const sandbox = {
    window: {},
    console
  };
  vm.createContext(sandbox);
  vm.runInContext(`${sanitized}\nwindow.__ZIGVIN_SEED_PRODUCTS__ = products;`, sandbox, {
    filename: resolved,
    timeout: 3000
  });

  const list = sandbox.window.__ZIGVIN_SEED_PRODUCTS__;
  if (!Array.isArray(list)) {
    throw new Error('Could not extract products array from js/data/products.js');
  }
  return list;
}

function normalizeVariants(variants) {
  if (!Array.isArray(variants)) return [];
  return variants.map((v) => ({
    id: String(v.id || ''),
    type: String(v.type || ''),
    label: String(v.label || ''),
    priceModifier: Number(v.priceModifier || 0),
    available: v.available !== false
  }));
}

function seedCatalog(db, productsFilePath) {
  const products = extractProductsFromFile(productsFilePath);
  const now = new Date().toISOString();

  const existingStmt = db.prepare(
    'SELECT product_id, name, category, variants_json FROM catalog_products WHERE product_id = ?'
  );
  const insertStmt = db.prepare(
    `INSERT INTO catalog_products (
      product_id, name, category, price, stock, low_stock_threshold, variants_json, active, updated_at
    ) VALUES (?, ?, ?, ?, ?, 3, ?, 1, ?)`
  );
  const updateStmt = db.prepare(
    `UPDATE catalog_products
     SET name = ?, category = ?, variants_json = ?, updated_at = ?
     WHERE product_id = ?`
  );

  let added = 0;
  let updated = 0;
  let skipped = 0;

  const tx = db.transaction(() => {
    for (const product of products) {
      const id = String(product.id || '').trim();
      if (!id) {
        skipped++;
        continue;
      }
      const name = String(product.name || '').trim();
      const category = String(product.category || '').trim();
      const price = Math.max(0, Number(product.price) || 0);
      const stock = Math.max(0, Math.floor(Number(product.stock) || 0));
      const variantsJson = JSON.stringify(normalizeVariants(product.variants));

      const existing = existingStmt.get(id);
      if (!existing) {
        insertStmt.run(id, name, category, price, stock, variantsJson, now);
        added++;
      } else if (
        existing.name !== name ||
        existing.category !== category ||
        existing.variants_json !== variantsJson
      ) {
        updateStmt.run(name, category, variantsJson, now, id);
        updated++;
      } else {
        skipped++;
      }
    }
  });

  tx();

  return { added, updated, skipped, total: products.length };
}

module.exports = {
  extractProductsFromFile,
  seedCatalog
};
