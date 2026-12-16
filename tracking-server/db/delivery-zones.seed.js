// Replace with the real rates from your courier before launch.

const DELIVERY_ZONE_SEEDS = [
  // Greater Accra (city-level rates)
  { region: 'Greater Accra', city: 'Accra Central', standard_fee: 30, express_fee: 50, nextday_fee: 80, standard_days: '1-2 business days', express_days: 'Same day or next business day' },
  { region: 'Greater Accra', city: 'Tema', standard_fee: 30, express_fee: 50, nextday_fee: 80, standard_days: '1-2 business days', express_days: 'Same day or next business day' },
  { region: 'Greater Accra', city: 'Spintex', standard_fee: 30, express_fee: 50, nextday_fee: 80, standard_days: '1-2 business days', express_days: 'Same day or next business day' },
  { region: 'Greater Accra', city: 'East Legon', standard_fee: 30, express_fee: 50, nextday_fee: 80, standard_days: '1-2 business days', express_days: 'Same day or next business day' },
  { region: 'Greater Accra', city: 'Madina', standard_fee: 30, express_fee: 50, nextday_fee: 80, standard_days: '1-2 business days', express_days: 'Same day or next business day' },
  { region: 'Greater Accra', city: 'Kasoa', standard_fee: 30, express_fee: 50, nextday_fee: 80, standard_days: '1-2 business days', express_days: 'Same day or next business day' },
  // Greater Accra (other areas fallback)
  { region: 'Greater Accra', city: null, standard_fee: 40, express_fee: 60, nextday_fee: 90, standard_days: '1-2 business days', express_days: 'Same day or next business day' },

  // Nearby regions
  { region: 'Ashanti', city: null, standard_fee: 70, express_fee: 110, nextday_fee: null, standard_days: '2-4 business days', express_days: '1-2 business days' },
  { region: 'Central', city: null, standard_fee: 70, express_fee: 110, nextday_fee: null, standard_days: '2-4 business days', express_days: '1-2 business days' },
  { region: 'Eastern', city: null, standard_fee: 70, express_fee: 110, nextday_fee: null, standard_days: '2-4 business days', express_days: '1-2 business days' },
  { region: 'Western', city: null, standard_fee: 70, express_fee: 110, nextday_fee: null, standard_days: '2-4 business days', express_days: '1-2 business days' },

  // Far regions (all 16 Ghana regions covered)
  { region: 'Western North', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'Volta', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'Oti', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'Northern', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'Savannah', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'North East', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'Upper East', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'Upper West', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'Bono', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'Bono East', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' },
  { region: 'Ahafo', city: null, standard_fee: 100, express_fee: 150, nextday_fee: null, standard_days: '4-7 business days', express_days: '2-3 business days' }
];

function seedDeliveryZones(db) {
  const existing = db.prepare('SELECT COUNT(*) AS cnt FROM delivery_zones').get();
  if (existing && existing.cnt > 0) return { seeded: 0 };

  const insert = db.prepare(
    `INSERT INTO delivery_zones (
      id, region, city, standard_fee, express_fee, nextday_fee,
      standard_days, express_days, active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );

  const tx = db.transaction(() => {
    DELIVERY_ZONE_SEEDS.forEach((zone, index) => {
      const slug = `${zone.region}-${zone.city || 'all'}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      insert.run(
        `dz-${String(index + 1).padStart(2, '0')}-${slug}`,
        zone.region,
        zone.city,
        zone.standard_fee,
        zone.express_fee,
        zone.nextday_fee,
        zone.standard_days,
        zone.express_days
      );
    });
  });
  tx();

  return { seeded: DELIVERY_ZONE_SEEDS.length };
}

module.exports = {
  DELIVERY_ZONE_SEEDS,
  seedDeliveryZones
};
