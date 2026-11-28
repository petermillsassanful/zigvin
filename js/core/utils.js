import { formatCurrency, getUserCurrency, setUserCurrency, getRates, SUPPORTED_CURRENCIES } from './currency.js';
export { getUserCurrency, setUserCurrency };
export const CURRENCY_SYMBOLS = SUPPORTED_CURRENCIES; // legacy compat alias

// Format price in selected currency
export function formatPrice(amountInGHS) {
  const currency = getUserCurrency();
  return formatCurrency(Number(amountInGHS) || 0, currency);
}

export const formatPriceGHS = formatPrice;

// Hash a password using SHA-256 (Web Crypto API)
// Returns a Promise that resolves to a hex string
export async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'zigvin_salt_2026');
  const hashBuffer = await crypto.subtle.digest(
    'SHA-256', 
    data
  );
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return hashHex;
}
export const debounce = (fn, delay = 250) => { let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); }; };
export const throttle = (fn, limit = 100) => { let waiting = false; return (...args) => { if (waiting) return; fn(...args); waiting = true; setTimeout(() => { waiting = false; }, limit); }; };
export const generateId = () => globalThis.crypto?.randomUUID?.() ?? `zigvin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const slugify = (text) => String(text ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const truncateText = (text, maxLength) => { const value = String(text ?? ''); const limit = Math.max(0, Number(maxLength) || 0); return value.length <= limit ? value : `${value.slice(0, Math.max(0, limit - 3)).trimEnd()}...`; };
export const getQueryParam = (key) => new URLSearchParams(window.location.search).get(key);
export const setQueryParam = (key, value) => { const url = new URL(window.location.href); value == null || value === '' ? url.searchParams.delete(key) : url.searchParams.set(key, value); window.history.replaceState({}, '', url); };
export const formatDate = (dateString) => { const date = new Date(dateString); return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date); };
export const calculateDiscount = (original, sale) => { const before = Number(original); const now = Number(sale); return before > 0 && now >= 0 && now < before ? Math.round((1 - now / before) * 100) : 0; };
export const getStarRating = (rating) => { const score = Math.max(0, Math.min(5, Number(rating) || 0)); const full = Math.floor(score); const half = score - full >= .5 ? 1 : 0; return `<span class="star-rating" role="img" aria-label="${score.toFixed(1)} out of 5 stars">${Array.from({ length: 5 }, (_, index) => `<svg aria-hidden="true" viewBox="0 0 20 20" class="${index < full ? 'is-full' : index === full && half ? 'is-half' : 'is-empty'}"><path d="m10 1.5 2.6 5.3 5.9.9-4.25 4.15 1 5.85L10 14.9l-5.25 2.8 1-5.85L1.5 7.7l5.9-.9z"/></svg>`).join('')}</span>`; };
export const scrollToTop = (smooth = true) => window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'instant' });
export const isInViewport = (element) => { if (!(element instanceof Element)) return false; const rect = element.getBoundingClientRect(); return rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth; };

export function renderSkeletonCards(containerId, count = 8) {
  const container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
  if (!container) return;
  
  container.innerHTML = Array(count).fill(`
    <div class="skeleton-card">
      <div class="skeleton-image"></div>
      <div class="skeleton-body">
        <div class="skeleton-line short"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line shorter"></div>
        <div class="skeleton-price"></div>
      </div>
      <div class="skeleton-btn"></div>
    </div>
  `).join('');
}

if (typeof window !== 'undefined') {
  Object.assign(window, {
    formatPrice, formatPriceGHS, getUserCurrency, setUserCurrency,
    CURRENCY_SYMBOLS, hashPassword,
    debounce, throttle, generateId, slugify,
    truncateText, getQueryParam, setQueryParam, formatDate, calculateDiscount,
    getStarRating, scrollToTop, isInViewport, renderSkeletonCards
  });
  window.hashPassword = hashPassword;
  window.formatPrice = formatPrice;
  window.getUserCurrency = getUserCurrency;
  window.setUserCurrency = setUserCurrency;
  window.CURRENCY_SYMBOLS = CURRENCY_SYMBOLS;
  window.renderSkeletonCards = renderSkeletonCards;

  function updateAllPrices() {
    document.querySelectorAll('[data-price-ghs]').forEach(el => {
      const ghs = parseFloat(el.dataset.priceGhs);
      if (!isNaN(ghs)) {
        el.textContent = formatPrice(ghs);
      }
    });
  }

  // When currency changes, re-render all visible prices
  window.addEventListener('currency:changed', updateAllPrices);

  // Update on initial load if user has non-GHS currency
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateAllPrices, { once: true });
  } else {
    updateAllPrices();
  }
}
