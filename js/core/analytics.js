import { getApiBase } from './api.js';

const CONSENT_KEY = 'zigvin_cookie_consent';
const VISITOR_KEY = 'zigvin_visitor_id';

export function getCookieConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY) || '';
  } catch {
    return '';
  }
}

export function hasAnalyticsConsent() {
  return getCookieConsent() !== 'essential';
}

function getVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
        ? crypto.randomUUID()
        : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return '';
  }
}

export function trackAnalyticsEvent(eventType, { page = '', productId = '', searchQuery = '', meta } = {}) {
  if (!hasAnalyticsConsent()) return;
  const visitorId = getVisitorId();
  if (!visitorId) return;

  const url = `${getApiBase()}/api/analytics/event`;
  const payload = {
    visitorId,
    eventType,
    page: page || document.body?.dataset?.page || location.pathname.split('/').pop() || 'home',
    productId: String(productId || ''),
    searchQuery: String(searchQuery || ''),
    ...(meta ? { meta } : {})
  };

  try {
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {});
  } catch {
    // Never break UI on analytics failure
  }
}

let pageTracked = false;
export function initPageAnalytics() {
  if (pageTracked || !hasAnalyticsConsent()) return;
  pageTracked = true;

  const page = document.body?.dataset?.page || location.pathname.split('/').pop() || 'home';
  const params = new URLSearchParams(location.search);
  const productId = params.get('id') || '';
  const searchQuery = params.get('q') || '';

  trackAnalyticsEvent('page_view', { page, productId, searchQuery });

  if (page === 'product' && productId) {
    trackAnalyticsEvent('product_view', { page, productId });
  }
  if (page === 'shop' && searchQuery) {
    trackAnalyticsEvent('search', { page, searchQuery });
  }
  if (page === 'checkout') {
    trackAnalyticsEvent('checkout_start', { page });
  }
}
