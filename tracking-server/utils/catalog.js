// Confirm the exact VAT/NHIL/GETFund rate and whether catalog prices include tax with an accountant before launch.
function getTaxRate() {
  const raw = Number(process.env.TAX_RATE);
  if (Number.isFinite(raw) && raw >= 0 && raw <= 1) {
    return raw;
  }
  return 0.10;
}

function parseVariants(variantsJson) {
  if (!variantsJson) return [];
  if (Array.isArray(variantsJson)) return variantsJson;
  try {
    const parsed = JSON.parse(variantsJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function resolveVariantSelection(variantsJson, { variantId, variant } = {}) {
  const variants = parseVariants(variantsJson);
  const rawInput = variantId !== undefined && variantId !== null && String(variantId).trim() !== ''
    ? String(variantId)
    : String(variant || '');

  const tokens = rawInput
    .split(/[/,]/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return {
      valid: true,
      priceModifier: 0,
      canonicalLabel: '',
      message: null
    };
  }

  if (variants.length === 0) {
    return {
      valid: false,
      priceModifier: 0,
      canonicalLabel: rawInput.trim(),
      message: 'Selected option is not available for this product.'
    };
  }

  const matched = [];
  const seenIds = new Set();

  for (const token of tokens) {
    const lower = token.toLowerCase();
    const found = variants.find(
      (v) => String(v.id || '').toLowerCase() === lower || String(v.label || '').toLowerCase() === lower
    );
    if (!found) {
      return {
        valid: false,
        priceModifier: 0,
        canonicalLabel: rawInput.trim(),
        message: `Option "${token}" is not available for this product.`
      };
    }
    if (found.available === false) {
      return {
        valid: false,
        priceModifier: 0,
        canonicalLabel: rawInput.trim(),
        message: `${found.label} is currently unavailable.`
      };
    }
    if (!seenIds.has(found.id)) {
      seenIds.add(found.id);
      matched.push(found);
    }
  }

  const priceModifier = matched.reduce((sum, v) => sum + (Number(v.priceModifier) || 0), 0);
  const canonicalLabel = matched.map((v) => v.label).join(' / ');

  return {
    valid: true,
    priceModifier,
    canonicalLabel,
    message: null
  };
}

function getStockStatus(stock, threshold = 3, active = 1) {
  const safeStock = Math.max(0, Number(stock) || 0);
  const capped = Math.min(10, safeStock);
  if (!active || safeStock <= 0) {
    return { stock: 0, status: 'out_of_stock' };
  }
  if (safeStock <= Number(threshold || 3)) {
    return { stock: capped, status: 'low_stock' };
  }
  return { stock: capped, status: 'in_stock' };
}

function validateCartLines(db, items) {
  const list = Array.isArray(items) ? items : [];
  const selectProduct = db.prepare('SELECT * FROM catalog_products WHERE product_id = ?');

  const lines = [];
  let correctedSubtotal = 0;
  let allValid = true;

  for (const item of list) {
    const productId = String(item.productId || item.id || '').trim();
    const requestedQuantity = Math.floor(Number(item.quantity) || 0);
    const row = productId ? selectProduct.get(productId) : null;

    if (!row || Number(row.active) !== 1) {
      allValid = false;
      lines.push({
        productId,
        variantId: item.variantId || '',
        variant: item.variant || '',
        valid: false,
        serverPrice: 0,
        available: 0,
        requestedQuantity,
        lineTotal: 0,
        message: 'This product is no longer available.'
      });
      continue;
    }

    const variantCheck = resolveVariantSelection(row.variants_json, {
      variantId: item.variantId,
      variant: item.variant
    });

    if (!variantCheck.valid) {
      allValid = false;
      lines.push({
        productId,
        variantId: item.variantId || '',
        variant: item.variant || '',
        valid: false,
        serverPrice: Math.max(0, Number(row.price)),
        available: Math.min(10, Math.max(0, Number(row.stock) || 0)),
        requestedQuantity,
        lineTotal: 0,
        message: variantCheck.message
      });
      continue;
    }

    const unitPrice = Number(Math.max(0, Number(row.price) + variantCheck.priceModifier).toFixed(2));
    const actualStock = Math.max(0, Number(row.stock) || 0);
    const availableCapped = Math.min(10, actualStock);

    let lineValid = true;
    let message = null;

    if (actualStock <= 0) {
      lineValid = false;
      message = `${row.name} is out of stock.`;
    } else if (requestedQuantity < 1) {
      lineValid = false;
      message = 'Quantity must be at least 1.';
    } else if (requestedQuantity > 10) {
      lineValid = false;
      message = 'Maximum quantity per item is 10.';
    } else if (requestedQuantity > actualStock) {
      lineValid = false;
      message = `Only ${actualStock} left in stock.`;
    }

    if (!lineValid) {
      allValid = false;
    }

    const effectiveQty = actualStock <= 0
      ? 0
      : Math.max(0, Math.min(requestedQuantity, actualStock, 10));
    const lineTotal = Number((unitPrice * effectiveQty).toFixed(2));
    correctedSubtotal += unitPrice * Math.max(0, requestedQuantity);

    lines.push({
      productId: row.product_id,
      name: row.name,
      variantId: item.variantId || '',
      variant: variantCheck.canonicalLabel,
      valid: lineValid,
      serverPrice: unitPrice,
      available: availableCapped,
      requestedQuantity,
      lineTotal,
      message
    });
  }

  return {
    allValid,
    correctedSubtotal: Number(correctedSubtotal.toFixed(2)),
    lines
  };
}

module.exports = {
  getTaxRate,
  parseVariants,
  resolveVariantSelection,
  getStockStatus,
  validateCartLines
};
