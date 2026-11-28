/**
 * currency.js — ZIGVIN Central Currency Engine
 * Pure ES Module. No dynamic imports.
 * All errors handled gracefully — this module never crashes the page.
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1. SUPPORTED_CURRENCIES
// ─────────────────────────────────────────────────────────────────────────────
export const SUPPORTED_CURRENCIES = {
  GHS: { code: 'GHS', name: 'Ghanaian Cedi',         symbol: 'GH₵',  flag: '🇬🇭', locale: 'en-GH', decimals: 2 },
  USD: { code: 'USD', name: 'US Dollar',              symbol: '$',    flag: '🇺🇸', locale: 'en-US', decimals: 2 },
  EUR: { code: 'EUR', name: 'Euro',                   symbol: '€',    flag: '🇪🇺', locale: 'en-IE', decimals: 2 },
  GBP: { code: 'GBP', name: 'British Pound',          symbol: '£',    flag: '🇬🇧', locale: 'en-GB', decimals: 2 },
  NGN: { code: 'NGN', name: 'Nigerian Naira',         symbol: '₦',    flag: '🇳🇬', locale: 'en-NG', decimals: 2 },
  AED: { code: 'AED', name: 'UAE Dirham',             symbol: 'AED',  flag: '🇦🇪', locale: 'en-AE', decimals: 2 },
  CAD: { code: 'CAD', name: 'Canadian Dollar',        symbol: 'CA$',  flag: '🇨🇦', locale: 'en-CA', decimals: 2 },
  AUD: { code: 'AUD', name: 'Australian Dollar',      symbol: 'A$',   flag: '🇦🇺', locale: 'en-AU', decimals: 2 },
  CNY: { code: 'CNY', name: 'Chinese Yuan',           symbol: '¥',    flag: '🇨🇳', locale: 'zh-CN', decimals: 2 },
  ZAR: { code: 'ZAR', name: 'South African Rand',     symbol: 'R',    flag: '🇿🇦', locale: 'en-ZA', decimals: 2 },
  KES: { code: 'KES', name: 'Kenyan Shilling',        symbol: 'KSh',  flag: '🇰🇪', locale: 'en-KE', decimals: 2 },
  JPY: { code: 'JPY', name: 'Japanese Yen',           symbol: '¥',    flag: '🇯🇵', locale: 'ja-JP', decimals: 0 },
  CHF: { code: 'CHF', name: 'Swiss Franc',            symbol: 'Fr',   flag: '🇨🇭', locale: 'de-CH', decimals: 2 },
  SAR: { code: 'SAR', name: 'Saudi Riyal',            symbol: 'SAR',  flag: '🇸🇦', locale: 'en-SA', decimals: 2 },
  QAR: { code: 'QAR', name: 'Qatari Riyal',           symbol: 'QAR',  flag: '🇶🇦', locale: 'en-QA', decimals: 2 },
  INR: { code: 'INR', name: 'Indian Rupee',           symbol: '₹',    flag: '🇮🇳', locale: 'en-IN', decimals: 2 },
  SGD: { code: 'SGD', name: 'Singapore Dollar',       symbol: 'S$',   flag: '🇸🇬', locale: 'en-SG', decimals: 2 },
  BRL: { code: 'BRL', name: 'Brazilian Real',         symbol: 'R$',   flag: '🇧🇷', locale: 'pt-BR', decimals: 2 },
  EGP: { code: 'EGP', name: 'Egyptian Pound',         symbol: 'EGP',  flag: '🇪🇬', locale: 'en-EG', decimals: 2 },
  RWF: { code: 'RWF', name: 'Rwandan Franc',          symbol: 'FRw',  flag: '🇷🇼', locale: 'en-RW', decimals: 0 },
  TZS: { code: 'TZS', name: 'Tanzanian Shilling',     symbol: 'TSh',  flag: '🇹🇿', locale: 'en-TZ', decimals: 0 },
  UGX: { code: 'UGX', name: 'Ugandan Shilling',       symbol: 'USh',  flag: '🇺🇬', locale: 'en-UG', decimals: 0 },
  ZMW: { code: 'ZMW', name: 'Zambian Kwacha',         symbol: 'ZK',   flag: '🇿🇲', locale: 'en-ZM', decimals: 2 },
  XAF: { code: 'XAF', name: 'Central African CFA',   symbol: 'FCFA', flag: '🌍',  locale: 'fr-CM', decimals: 0 },
  XOF: { code: 'XOF', name: 'West African CFA',      symbol: 'CFA',  flag: '🌍',  locale: 'fr-SN', decimals: 0 },
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. DEFAULT_RATES (GHS = 1)
// ─────────────────────────────────────────────────────────────────────────────
export const DEFAULT_RATES = {
  GHS: 1,
  USD: 0.065,
  EUR: 0.060,
  GBP: 0.051,
  NGN: 107,
  AED: 0.239,
  CAD: 0.090,
  AUD: 0.100,
  CNY: 0.471,
  ZAR: 1.185,
  KES: 8.42,
  JPY: 9.93,
  CHF: 0.058,
  SAR: 0.244,
  QAR: 0.237,
  INR: 5.47,
  SGD: 0.088,
  BRL: 0.374,
  EGP: 3.19,
  RWF: 89.5,
  TZS: 170,
  UGX: 245,
  ZMW: 1.74,
  XAF: 39.3,
  XOF: 39.3,
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. COUNTRY_CURRENCY_MAP (ISO-3166-1 alpha-2 → currency code)
// ─────────────────────────────────────────────────────────────────────────────
export const COUNTRY_CURRENCY_MAP = {
  // Africa
  GH: 'GHS',
  NG: 'NGN',
  KE: 'KES',
  ZA: 'ZAR',
  EG: 'EGP',
  RW: 'RWF',
  TZ: 'TZS',
  UG: 'UGX',
  ZM: 'ZMW',
  CM: 'XAF',
  CF: 'XAF',
  CG: 'XAF',
  GA: 'XAF',
  GQ: 'XAF',
  TD: 'XAF',
  SN: 'XOF',
  BF: 'XOF',
  BJ: 'XOF',
  CI: 'XOF',
  GW: 'XOF',
  ML: 'XOF',
  NE: 'XOF',
  TG: 'XOF',
  // Americas
  US: 'USD',
  CA: 'CAD',
  BR: 'BRL',
  // Europe — EUR zone
  DE: 'EUR',
  FR: 'EUR',
  IT: 'EUR',
  ES: 'EUR',
  NL: 'EUR',
  BE: 'EUR',
  AT: 'EUR',
  PT: 'EUR',
  IE: 'EUR',
  FI: 'EUR',
  GR: 'EUR',
  LU: 'EUR',
  MT: 'EUR',
  CY: 'EUR',
  SK: 'EUR',
  SI: 'EUR',
  EE: 'EUR',
  LV: 'EUR',
  LT: 'EUR',
  // Europe — non-EUR
  GB: 'GBP',
  CH: 'CHF',
  // Asia-Pacific
  JP: 'JPY',
  CN: 'CNY',
  IN: 'INR',
  SG: 'SGD',
  AU: 'AUD',
  // Middle East
  AE: 'AED',
  SA: 'SAR',
  QA: 'QAR',
};

// ─────────────────────────────────────────────────────────────────────────────
// LocalStorage keys & cache TTL (must be declared before module-level state)
// ─────────────────────────────────────────────────────────────────────────────
const LS_RATES_KEY = 'zigvin_exchange_rates_v1';
const LS_PREFS_KEY = 'zigvin_preferences';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// ─────────────────────────────────────────────────────────────────────────────
// Module-level state
// ─────────────────────────────────────────────────────────────────────────────
let _rates = { ...DEFAULT_RATES };
let _ratesTs = null;

// Synchronously hydrate from cache if available
try {
  if (typeof localStorage !== 'undefined') {
    const raw = localStorage.getItem(LS_RATES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.rates && parsed.ts && (Date.now() - parsed.ts < CACHE_TTL_MS)) {
        _rates = parsed.rates;
        _ratesTs = new Date(parsed.ts);
      }
    }
  }
} catch (_) {}

// ─────────────────────────────────────────────────────────────────────────────
// 4. fetchLiveRates()
// ─────────────────────────────────────────────────────────────────────────────
export async function fetchLiveRates() {
  try {
    const response = await fetch('https://open.er-api.com/v6/latest/GHS');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data || !data.rates) throw new Error('Malformed response');

    const rates = data.rates;
    // Ensure GHS = 1 in the rates object
    rates.GHS = 1;

    try {
      localStorage.setItem(LS_RATES_KEY, JSON.stringify({ rates, ts: Date.now() }));
    } catch (_) { /* storage quota or private mode — ignore */ }

    _rates = rates;
    _ratesTs = new Date();
    return rates;
  } catch (_) {
    // Fall back to cached or defaults
    const cached = getCachedRates();
    if (cached) {
      _rates = cached.rates;
      _ratesTs = new Date(cached.ts);
      return cached.rates;
    }
    _rates = { ...DEFAULT_RATES };
    _ratesTs = null;
    return _rates;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. getCachedRates()
// ─────────────────────────────────────────────────────────────────────────────
export function getCachedRates() {
  try {
    const raw = localStorage.getItem(LS_RATES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.rates || !parsed.ts) return null;
    if (Date.now() - parsed.ts >= CACHE_TTL_MS) return null;
    return { rates: parsed.rates, ts: parsed.ts, fromCache: true };
  } catch (_) {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. initRates()
// ─────────────────────────────────────────────────────────────────────────────
export async function initRates() {
  try {
    const cached = getCachedRates();
    if (cached) {
      _rates = cached.rates;
      _ratesTs = new Date(cached.ts);
      return;
    }
    await fetchLiveRates();
  } catch (_) {
    // Safety net — should never reach here given fetchLiveRates never throws
    _rates = { ...DEFAULT_RATES };
    _ratesTs = null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. getRates()
// ─────────────────────────────────────────────────────────────────────────────
export function getRates() {
  return _rates;
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. getRatesTimestamp()
// ─────────────────────────────────────────────────────────────────────────────
export function getRatesTimestamp() {
  return _ratesTs;
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. convertPrice(amountInGHS, targetCurrency)
// ─────────────────────────────────────────────────────────────────────────────
export function convertPrice(amountInGHS, targetCurrency) {
  try {
    const rate = _rates[targetCurrency];
    if (rate == null || isNaN(rate)) return amountInGHS;
    return amountInGHS * rate;
  } catch (_) {
    return amountInGHS;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. formatCurrency(amountInGHS, targetCurrency)
// ─────────────────────────────────────────────────────────────────────────────
export function formatCurrency(amountInGHS, targetCurrency) {
  try {
    const converted = convertPrice(amountInGHS, targetCurrency);
    const meta = SUPPORTED_CURRENCIES[targetCurrency];

    if (targetCurrency === 'GHS' || !meta) {
      // Custom GHS format: GH₵ X,XXX.XX
      const formatted = new Intl.NumberFormat('en-GH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(converted);
      return `GH₵ ${formatted}`;
    }

    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    }).format(converted);
  } catch (_) {
    // Last-resort plain fallback
    try {
      const converted = convertPrice(amountInGHS, targetCurrency);
      const meta = SUPPORTED_CURRENCIES[targetCurrency];
      const sym = meta ? meta.symbol : targetCurrency;
      return `${sym} ${converted.toFixed(2)}`;
    } catch (__) {
      return String(amountInGHS);
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Preference helpers (internal)
// ─────────────────────────────────────────────────────────────────────────────
function _loadPrefs() {
  try {
    const raw = localStorage.getItem(LS_PREFS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function _savePrefs(prefs) {
  try {
    localStorage.setItem(LS_PREFS_KEY, JSON.stringify(prefs));
  } catch (_) { /* ignore */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. getUserCurrency()
// ─────────────────────────────────────────────────────────────────────────────
export function getUserCurrency() {
  try {
    const prefs = _loadPrefs();
    return prefs.currency || 'GHS';
  } catch (_) {
    return 'GHS';
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. setUserCurrency(code, isManual)
// ─────────────────────────────────────────────────────────────────────────────
export function setUserCurrency(code, isManual = true) {
  try {
    const prefs = _loadPrefs();
    prefs.currency = code;
    if (isManual) {
      prefs.currencyManual = true;
    }
    _savePrefs(prefs);
    try {
      window.dispatchEvent(new CustomEvent('currency:changed', { detail: { currency: code } }));
    } catch (_) { /* non-browser environment — ignore */ }
  } catch (_) { /* ignore */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. isManuallySet()
// ─────────────────────────────────────────────────────────────────────────────
export function isManuallySet() {
  try {
    const prefs = _loadPrefs();
    return prefs.currencyManual === true;
  } catch (_) {
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 14. setManualCurrency(code)
// ─────────────────────────────────────────────────────────────────────────────
export function setManualCurrency(code) {
  setUserCurrency(code, true);
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. detectCountryAndSuggestCurrency()
// ─────────────────────────────────────────────────────────────────────────────
export async function detectCountryAndSuggestCurrency() {
  try {
    if (isManuallySet()) return;

    const response = await fetch('https://api.country.is/');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    const country = data && data.country;
    if (!country) throw new Error('No country in response');

    const suggestedCode = COUNTRY_CURRENCY_MAP[country];
    if (!suggestedCode) return; // No mapping — leave as is

    const current = getUserCurrency();
    if (suggestedCode !== current) {
      setUserCurrency(suggestedCode, false); // auto-detected, NOT manual
    }
  } catch (_) {
    // Fall back silently — do not change currency
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 16. getAllCurrencies()
// ─────────────────────────────────────────────────────────────────────────────
export function getAllCurrencies() {
  const POPULAR_ORDER = ['USD', 'EUR', 'GBP', 'NGN', 'AED', 'CAD', 'AUD', 'CNY', 'ZAR', 'KES'];

  const all = Object.values(SUPPORTED_CURRENCIES);

  const ghs    = all.filter(c => c.code === 'GHS');
  const popular = POPULAR_ORDER
    .map(code => all.find(c => c.code === code))
    .filter(Boolean);
  const rest   = all
    .filter(c => c.code !== 'GHS' && !POPULAR_ORDER.includes(c.code))
    .sort((a, b) => a.name.localeCompare(b.name));

  return [...ghs, ...popular, ...rest];
}

// ─────────────────────────────────────────────────────────────────────────────
// Browser Auto-Init
// ─────────────────────────────────────────────────────────────────────────────
if (typeof window !== 'undefined') {
  initRates().then(() => {
    if (!isManuallySet()) {
      detectCountryAndSuggestCurrency();
    }
  }).catch(() => {});
}
