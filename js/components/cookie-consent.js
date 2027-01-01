import { getCookieConsent, initPageAnalytics } from '../core/analytics.js';

const CONSENT_KEY = 'zigvin_cookie_consent';

function saveConsent(choice) {
  try {
    localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    // Ignore storage restriction
  }
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `zigvin_consent=${encodeURIComponent(choice)}; path=/; max-age=15552000; SameSite=Lax${secure}`;
}

function injectStyles() {
  if (document.getElementById('zgv-consent-style')) return;
  const style = document.createElement('style');
  style.id = 'zgv-consent-style';
  style.textContent = `
    .zgv-consent-bar {
      position: fixed;
      left: 16px;
      right: 16px;
      bottom: 16px;
      z-index: 1100;
      max-width: 720px;
      margin: 0 auto;
      padding: 18px 20px;
      border-radius: 14px;
      background: #141414;
      color: #f5f5f5;
      box-shadow: 0 18px 45px rgba(0, 0, 0, 0.28);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      font-size: 13px;
      line-height: 1.5;
    }
    .zgv-consent-copy { flex: 1 1 320px; }
    .zgv-consent-copy strong { display: block; font-size: 14px; margin-bottom: 4px; color: #fff; }
    .zgv-consent-copy a { color: #ff6b78; text-decoration: underline; }
    .zgv-consent-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .zgv-consent-btn {
      padding: 9px 15px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid rgba(255, 255, 255, 0.24);
      background: transparent;
      color: #fff;
    }
    .zgv-consent-btn--accept {
      background: #e8192c;
      border-color: #e8192c;
    }
    @media (max-width: 600px) {
      .zgv-consent-bar { left: 10px; right: 10px; bottom: 10px; padding: 15px; }
      .zgv-consent-actions { width: 100%; }
      .zgv-consent-btn { flex: 1; text-align: center; }
    }
  `;
  document.head.appendChild(style);
}

export function initCookieConsent() {
  const existing = getCookieConsent();
  if (existing === 'all') {
    initPageAnalytics();
    return;
  }
  if (existing === 'essential') {
    return;
  }
  if (document.getElementById('zgv-consent-bar')) return;

  injectStyles();

  const banner = document.createElement('aside');
  banner.id = 'zgv-consent-bar';
  banner.className = 'zgv-consent-bar';
  banner.setAttribute('aria-label', 'Site preferences');
  banner.innerHTML = `
    <div class="zgv-consent-copy">
      <strong>Cookies on ZIGVIN</strong>
      We use essential cookies for your cart and account, and optional analytics cookies to understand what shoppers view and search so we can improve the store.
      <a href="cookies.html">Cookie Policy</a>
    </div>
    <div class="zgv-consent-actions">
      <button type="button" class="zgv-consent-btn" data-consent-choice="essential">Essential Only</button>
      <button type="button" class="zgv-consent-btn zgv-consent-btn--accept" data-consent-choice="all">Accept All</button>
    </div>
  `;

  banner.querySelectorAll('[data-consent-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = btn.dataset.consentChoice;
      saveConsent(choice);
      banner.remove();
      if (choice === 'all') {
        initPageAnalytics();
      }
    });
  });

  document.body.appendChild(banner);
}
