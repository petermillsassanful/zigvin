const fs = require('fs');
const path = require('path');
const vm = require('vm');

function extractProductsFromFrontend(frontendProductsPath) {
  const resolved = frontendProductsPath || path.resolve(__dirname, '..', '..', 'js', 'data', 'products.js');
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

function exportCatalogToJson(frontendProductsPath, outputJsonPath) {
  const products = extractProductsFromFrontend(frontendProductsPath);
  const outPath = outputJsonPath || path.resolve(__dirname, '..', 'db', 'catalog.json');

  const exported = products
    .filter((p) => p && String(p.id || '').trim())
    .map((p) => {
      const entry = {
        id: String(p.id).trim(),
        name: String(p.name || '').trim(),
        category: String(p.category || '').trim(),
        price: Math.max(0, Number(p.price) || 0),
        stock: Math.max(0, Math.floor(Number(p.stock) || 0)),
        variants: normalizeVariants(p.variants)
      };
      const threshold = p.low_stock_threshold ?? p.lowStockThreshold;
      if (threshold !== undefined && threshold !== null && Number.isFinite(Number(threshold))) {
        entry.low_stock_threshold = Math.max(0, Math.floor(Number(threshold)));
      }
      return entry;
    });

  fs.writeFileSync(outPath, `${JSON.stringify(exported, null, 2)}\n`, 'utf8');
  return { count: exported.length, outputPath: outPath };
}

if (require.main === module) {
  const { count, outputPath } = exportCatalogToJson();
  console.log(`Exported ${count} products to ${outputPath}`);
}

module.exports = {
  extractProductsFromFrontend,
  exportCatalogToJson
};
