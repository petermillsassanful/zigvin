function getFreeShippingThreshold() {
  const raw = Number(process.env.FREE_SHIPPING_THRESHOLD);
  return Number.isFinite(raw) && raw >= 0 ? raw : 5000;
}

function normalizeDeliveryMethod(raw) {
  const val = String(raw || 'standard').trim().toLowerCase();
  if (val === 'nextday' || val === 'next-day' || val === 'next_day') return 'next-day';
  if (val === 'express') return 'express';
  return 'standard';
}

function getDeliveryRegions(db) {
  const rows = db.prepare(
    `SELECT region, city, standard_fee, express_fee, nextday_fee, standard_days, express_days
     FROM delivery_zones
     WHERE active = 1
     ORDER BY CASE WHEN region = 'Greater Accra' THEN 0 ELSE 1 END, region ASC, city ASC`
  ).all();

  const regionMap = new Map();
  for (const row of rows) {
    if (!regionMap.has(row.region)) {
      regionMap.set(row.region, {
        region: row.region,
        cities: []
      });
    }
    if (row.city) {
      regionMap.get(row.region).cities.push(row.city);
    }
  }
  return Array.from(regionMap.values());
}

function findDeliveryZone(db, region, city) {
  const reg = String(region || '').trim();
  const cty = String(city || '').trim();
  if (!reg) return null;

  if (cty) {
    const cityMatch = db.prepare(
      `SELECT * FROM delivery_zones
       WHERE active = 1 AND LOWER(region) = LOWER(?) AND LOWER(city) = LOWER(?)
       LIMIT 1`
    ).get(reg, cty);
    if (cityMatch) return cityMatch;
  }

  return db.prepare(
    `SELECT * FROM delivery_zones
     WHERE active = 1 AND LOWER(region) = LOWER(?) AND city IS NULL
     LIMIT 1`
  ).get(reg) || null;
}

const INTERNATIONAL_RATES = {
  nigeria: { standardFee: 180, expressFee: 320, standardDays: '4-7 business days', expressDays: '2-4 business days' },
  kenya: { standardFee: 220, expressFee: 380, standardDays: '5-8 business days', expressDays: '3-5 business days' },
  'south africa': { standardFee: 220, expressFee: 380, standardDays: '5-8 business days', expressDays: '3-5 business days' },
  'united kingdom': { standardFee: 250, expressFee: 450, standardDays: '7-12 business days', expressDays: '3-5 business days' },
  'united states': { standardFee: 280, expressFee: 480, standardDays: '7-14 business days', expressDays: '4-6 business days' },
  canada: { standardFee: 280, expressFee: 480, standardDays: '7-14 business days', expressDays: '4-6 business days' }
};

function getDeliveryQuote(db, { country = 'Ghana', region, city = '', method = 'standard', subtotal = 0, freeShippingPromo = false }) {
  const normalizedCountry = String(country || 'Ghana').trim().toLowerCase();
  const threshold = getFreeShippingThreshold();

  if (normalizedCountry && normalizedCountry !== 'ghana') {
    const intl = INTERNATIONAL_RATES[normalizedCountry] || {
      standardFee: 280,
      expressFee: 480,
      standardDays: '7-14 business days',
      expressDays: '4-6 business days'
    };
    const availableMethods = [
      {
        id: 'standard',
        label: 'International Standard',
        fee: intl.standardFee,
        baseFee: intl.standardFee,
        freeShippingApplied: false,
        estimatedDays: intl.standardDays
      },
      {
        id: 'express',
        label: 'International Express',
        fee: intl.expressFee,
        baseFee: intl.expressFee,
        freeShippingApplied: false,
        estimatedDays: intl.expressDays
      }
    ];
    const requestedMethod = normalizeDeliveryMethod(method);
    const selected = availableMethods.find((m) => m.id === requestedMethod);
    return {
      region: String(region || '').trim() || country,
      city: String(city || '').trim() || null,
      methodSupported: Boolean(selected),
      selectedMethod: selected ? selected.id : null,
      fee: selected ? selected.fee : null,
      freeShippingApplied: false,
      estimatedDays: selected ? selected.estimatedDays : null,
      freeShippingThreshold: threshold,
      availableMethods
    };
  }

  const zone = findDeliveryZone(db, region, city);
  if (!zone) {
    return null;
  }

  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  const standardFree = Boolean(freeShippingPromo || safeSubtotal >= threshold);

  const availableMethods = [
    {
      id: 'standard',
      label: 'Standard Delivery',
      fee: standardFree ? 0 : Number(zone.standard_fee),
      baseFee: Number(zone.standard_fee),
      freeShippingApplied: standardFree,
      estimatedDays: zone.standard_days
    }
  ];

  if (zone.express_fee !== null && zone.express_fee !== undefined) {
    availableMethods.push({
      id: 'express',
      label: 'Express Delivery',
      fee: Number(zone.express_fee),
      baseFee: Number(zone.express_fee),
      freeShippingApplied: false,
      estimatedDays: zone.express_days || '1-2 business days'
    });
  }

  if (zone.nextday_fee !== null && zone.nextday_fee !== undefined) {
    availableMethods.push({
      id: 'next-day',
      label: 'Next Day Delivery',
      fee: Number(zone.nextday_fee),
      baseFee: Number(zone.nextday_fee),
      freeShippingApplied: false,
      estimatedDays: 'Order before 2pm'
    });
  }

  const requestedMethod = normalizeDeliveryMethod(method);
  const selected = availableMethods.find((m) => m.id === requestedMethod);

  return {
    region: zone.region,
    city: zone.city || city || null,
    methodSupported: Boolean(selected),
    selectedMethod: selected ? selected.id : null,
    fee: selected ? selected.fee : null,
    freeShippingApplied: selected ? selected.freeShippingApplied : false,
    estimatedDays: selected ? selected.estimatedDays : null,
    freeShippingThreshold: threshold,
    availableMethods
  };
}

module.exports = {
  getFreeShippingThreshold,
  normalizeDeliveryMethod,
  getDeliveryRegions,
  findDeliveryZone,
  getDeliveryQuote
};
