const PROMO_SEEDS = [
  {
    code: 'ZIGVIN10',
    type: 'percent',
    value: 10,
    min_subtotal: 0,
    max_discount: null,
    usage_limit: null,
    per_user_limit: 1,
    active: 1
  },
  {
    code: 'SAVE20',
    type: 'percent',
    value: 20,
    min_subtotal: 0,
    max_discount: null,
    usage_limit: null,
    per_user_limit: 1,
    active: 1
  },
  {
    code: 'FREESHIP',
    type: 'free_shipping',
    value: 0,
    min_subtotal: 0,
    max_discount: null,
    usage_limit: null,
    per_user_limit: 1,
    active: 1
  },
  // Private shareable and special-event 10% promo codes (not shown on storefront)
  {
    code: 'ZGV-VIP492',
    type: 'percent',
    value: 10,
    min_subtotal: 0,
    max_discount: null,
    usage_limit: null,
    per_user_limit: 1,
    active: 1
  },
  {
    code: 'ZGV-GIFT73',
    type: 'percent',
    value: 10,
    min_subtotal: 0,
    max_discount: null,
    usage_limit: null,
    per_user_limit: 1,
    active: 1
  },
  {
    code: 'ZGV-EVT206',
    type: 'percent',
    value: 10,
    min_subtotal: 0,
    max_discount: null,
    usage_limit: null,
    per_user_limit: 1,
    active: 1
  },
  {
    code: 'ZGV-FEST84',
    type: 'percent',
    value: 10,
    min_subtotal: 0,
    max_discount: null,
    usage_limit: null,
    per_user_limit: 1,
    active: 1
  }
];

function seedPromoCodes(db) {
  const insert = db.prepare(
    `INSERT OR IGNORE INTO promo_codes (
      code, type, value, min_subtotal, max_discount,
      usage_limit, used_count, per_user_limit, starts_at, expires_at, active
    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, NULL, NULL, ?)`
  );

  const tx = db.transaction(() => {
    for (const promo of PROMO_SEEDS) {
      insert.run(
        promo.code,
        promo.type,
        promo.value,
        promo.min_subtotal,
        promo.max_discount,
        promo.usage_limit,
        promo.per_user_limit,
        promo.active
      );
    }
  });
  tx();
}

module.exports = {
  PROMO_SEEDS,
  seedPromoCodes
};
