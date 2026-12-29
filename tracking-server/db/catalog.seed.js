const fs = require('fs');
const path = require('path');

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

function loadCatalogFromJson(catalogJsonPath) {
  const resolved = catalogJsonPath || path.join(__dirname, 'catalog.json');
  const raw = fs.readFileSync(resolved, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`Invalid catalog JSON format in ${resolved}`);
  }
  return parsed;
}

function seedCatalog(db, catalogJsonPath) {
  const products = loadCatalogFromJson(catalogJsonPath);
  const now = new Date().toISOString();

  const existingStmt = db.prepare(
    'SELECT product_id, name, category, variants_json FROM catalog_products WHERE product_id = ?'
  );
  const insertStmt = db.prepare(
    `INSERT INTO catalog_products (
      product_id, name, category, price, stock, low_stock_threshold, variants_json, active, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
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
      const rawThreshold = product.low_stock_threshold ?? product.lowStockThreshold;
      const threshold = rawThreshold !== undefined && rawThreshold !== null && Number.isFinite(Number(rawThreshold))
        ? Math.max(0, Math.floor(Number(rawThreshold)))
        : 3;
      const variantsJson = JSON.stringify(normalizeVariants(product.variants));

      const existing = existingStmt.get(id);
      if (!existing) {
        insertStmt.run(id, name, category, price, stock, threshold, variantsJson, now);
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

    // Ensure retired temporary test product is deactivated while preserving any order records
    db.prepare(
      `UPDATE catalog_products
       SET active = 0, stock = 0, updated_at = ?
       WHERE product_id = 'zgv-test-1' AND (active != 0 OR stock != 0)`
    ).run(now);
  });

  tx();

  return { added, updated, skipped, total: products.length };
}

module.exports = {
  loadCatalogFromJson,
  seedCatalog
};
