function formatGhsAmount(amount) {
  return Number(amount || 0).toFixed(2);
}

function evaluatePromoCode(db, { code, subtotal = 0, email = '', userId = null }) {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!normalizedCode) {
    return {
      valid: false,
      code: '',
      type: null,
      discount: 0,
      freeShipping: false,
      message: 'This code is not valid.'
    };
  }

  const promo = db.prepare('SELECT * FROM promo_codes WHERE UPPER(code) = ?').get(normalizedCode);
  if (!promo || Number(promo.active) !== 1) {
    return {
      valid: false,
      code: normalizedCode,
      type: null,
      discount: 0,
      freeShipping: false,
      message: 'This code is not valid.'
    };
  }

  const nowIso = new Date().toISOString();
  if ((promo.starts_at && nowIso < promo.starts_at) || (promo.expires_at && nowIso > promo.expires_at)) {
    return {
      valid: false,
      code: promo.code,
      type: promo.type,
      discount: 0,
      freeShipping: false,
      message: 'This code has expired.'
    };
  }

  if (promo.usage_limit !== null && promo.usage_limit !== undefined && Number(promo.used_count) >= Number(promo.usage_limit)) {
    return {
      valid: false,
      code: promo.code,
      type: promo.type,
      discount: 0,
      freeShipping: false,
      message: 'This code has expired.'
    };
  }

  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  const minSubtotal = Number(promo.min_subtotal) || 0;
  if (minSubtotal > 0 && safeSubtotal < minSubtotal) {
    const needed = Math.max(0.01, minSubtotal - safeSubtotal);
    return {
      valid: false,
      code: promo.code,
      type: promo.type,
      discount: 0,
      freeShipping: false,
      message: `Spend GHS ${formatGhsAmount(needed)} more to use this code.`
    };
  }

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const perUserLimit = promo.per_user_limit === null || promo.per_user_limit === undefined
    ? null
    : Number(promo.per_user_limit);

  if (perUserLimit !== null && perUserLimit > 0 && (normalizedEmail || userId)) {
    let usedByCustomer = 0;
    if (normalizedEmail && userId) {
      const row = db.prepare(
        'SELECT COUNT(*) AS cnt FROM promo_redemptions WHERE code = ? AND (LOWER(email) = ? OR user_id = ?)'
      ).get(promo.code, normalizedEmail, userId);
      usedByCustomer = Number(row?.cnt || 0);
    } else if (normalizedEmail) {
      const row = db.prepare(
        'SELECT COUNT(*) AS cnt FROM promo_redemptions WHERE code = ? AND LOWER(email) = ?'
      ).get(promo.code, normalizedEmail);
      usedByCustomer = Number(row?.cnt || 0);
    } else if (userId) {
      const row = db.prepare(
        'SELECT COUNT(*) AS cnt FROM promo_redemptions WHERE code = ? AND user_id = ?'
      ).get(promo.code, userId);
      usedByCustomer = Number(row?.cnt || 0);
    }

    if (usedByCustomer >= perUserLimit) {
      return {
        valid: false,
        code: promo.code,
        type: promo.type,
        discount: 0,
        freeShipping: false,
        message: 'You have already used this code.'
      };
    }
  }

  let discount = 0;
  let freeShipping = false;

  if (promo.type === 'percent') {
    discount = (safeSubtotal * Number(promo.value)) / 100;
  } else if (promo.type === 'fixed') {
    discount = Math.min(safeSubtotal, Number(promo.value));
  } else if (promo.type === 'free_shipping') {
    freeShipping = true;
    discount = 0;
  }

  if (promo.max_discount !== null && promo.max_discount !== undefined && promo.type !== 'free_shipping') {
    discount = Math.min(discount, Number(promo.max_discount));
  }

  discount = Number(Math.max(0, Math.min(safeSubtotal, discount)).toFixed(2));

  return {
    valid: true,
    code: promo.code,
    type: promo.type,
    discount,
    freeShipping,
    message: `${promo.code} applied.`
  };
}

module.exports = {
  evaluatePromoCode
};
