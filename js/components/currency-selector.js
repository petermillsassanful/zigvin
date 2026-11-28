/**
 * currency-selector.js
 * Interactive currency selector UI component for ZIGVIN.
 * Called from navbar.js via initCurrencySelector().
 */

import {
  SUPPORTED_CURRENCIES,
  getAllCurrencies,
  getUserCurrency,
  setManualCurrency,
  getRates,
  getRatesTimestamp,
} from '../core/currency.js';

// ─── Module-level state ───────────────────────────────────────────────────────

/** The last trigger element that opened the modal (for focus restore). */
let _lastTrigger = null;

/** The <dialog> element, created once. */
let _modal = null;

/** Cached reference to the search input. */
let _searchInput = null;

/** requestAnimationFrame handle for search filtering. */
let _searchRaf = null;

/** Popular currency codes shown as chips. */
const POPULAR_CODES = ['GHS', 'USD', 'EUR', 'GBP', 'NGN', 'AED', 'CAD', 'AUD'];

// ─── SVG helpers ─────────────────────────────────────────────────────────────

function chevronSVG() {
  return `<svg aria-hidden="true" focusable="false" width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function checkmarkSVG() {
  return `<svg class="cli-checkmark" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 8L6.5 11.5L13 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

// ─── Currency data helpers ────────────────────────────────────────────────────

function getCurrencyMeta(code) {
  return SUPPORTED_CURRENCIES[code] || null;
}

function formatRate(code) {
  const rates = getRates();
  const rate = rates[code];
  if (!rate && rate !== 0) return '';
  // Show 1 GHS ≈ X CODE
  const decimals = (getCurrencyMeta(code) || {}).decimals ?? 2;
  return rate.toFixed(decimals);
}

// ─── Build / inject modal ─────────────────────────────────────────────────────

function buildModal() {
  if (_modal) return _modal;

  const dialog = document.createElement('dialog');
  dialog.id = 'currency-modal';
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Currency selector');

  dialog.innerHTML = `
    <div class="currency-modal-backdrop">
      <div class="currency-modal-panel" role="document">
        <div class="currency-modal-header">
          <h2>Select Currency</h2>
          <div class="currency-rates-info"><span id="currency-rates-timestamp"></span></div>
          <button type="button" class="currency-modal-close" aria-label="Close">×</button>
        </div>
        <div class="currency-modal-search">
          <input type="search" id="currency-search" placeholder="Search currency or country…" autocomplete="off" aria-label="Search currencies">
        </div>
        <div class="currency-popular-section">
          <p class="currency-section-label">Popular</p>
          <div class="currency-chips" id="currency-chips"></div>
        </div>
        <div class="currency-list-section">
          <p class="currency-section-label">All Currencies</p>
          <ul class="currency-list" id="currency-list" role="listbox" aria-label="Select a currency"></ul>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(dialog);
  _modal = dialog;

  // ── Close button ──
  dialog.querySelector('.currency-modal-close').addEventListener('click', closeModal);

  // ── Backdrop click (click outside panel) ──
  dialog.querySelector('.currency-modal-backdrop').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  // ── Escape key ──
  dialog.addEventListener('keydown', onModalKeydown);

  // ── Search ──
  _searchInput = dialog.querySelector('#currency-search');
  _searchInput.addEventListener('input', onSearchInput);

  // ── Chip / list delegation ──
  dialog.querySelector('#currency-chips').addEventListener('click', onCurrencySelect);
  dialog.querySelector('#currency-list').addEventListener('click', onCurrencySelect);

  return dialog;
}

// ─── Populate modal content ───────────────────────────────────────────────────

function populateModal() {
  const currentCode = getUserCurrency();
  const tsEl = document.getElementById('currency-rates-timestamp');
  const ts = getRatesTimestamp();
  if (tsEl) {
    if (ts) {
      tsEl.textContent = `Rates updated: ${ts.toLocaleString()}`;
    } else {
      tsEl.textContent = 'Using fallback rates';
    }
  }

  // Popular chips
  const chipsEl = document.getElementById('currency-chips');
  if (chipsEl) {
    chipsEl.innerHTML = '';
    POPULAR_CODES.forEach((code) => {
      const meta = getCurrencyMeta(code);
      if (!meta) return;
      const isActive = code === currentCode;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'currency-chip' + (isActive ? ' is-active' : '');
      btn.dataset.code = code;
      btn.setAttribute('aria-pressed', String(isActive));
      btn.textContent = `${meta.flag} ${code}`;
      chipsEl.appendChild(btn);
    });
  }

  // Full list
  const listEl = document.getElementById('currency-list');
  if (listEl) {
    listEl.innerHTML = '';
    const all = getAllCurrencies();
    all.forEach((meta) => {
      const { code, name, flag } = meta;
      const isActive = code === currentCode;
      const rateStr = formatRate(code);

      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(isActive));

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'currency-list-item' + (isActive ? ' is-active' : '');
      btn.dataset.code = code;

      btn.innerHTML = `
        <span class="cli-flag">${flag}</span>
        <span class="cli-info">
          <strong class="cli-code">${code}</strong>
          <span class="cli-name">${name}</span>
        </span>
        <span class="cli-rate">1 GHS ≈ ${rateStr} ${code}</span>
        ${isActive ? checkmarkSVG() : ''}
      `;

      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  // Reset search
  if (_searchInput) {
    _searchInput.value = '';
  }
}

// ─── Search / filter ──────────────────────────────────────────────────────────

function onSearchInput() {
  if (_searchRaf) cancelAnimationFrame(_searchRaf);
  _searchRaf = requestAnimationFrame(filterList);
}

function filterList() {
  const query = (_searchInput ? _searchInput.value : '').trim().toLowerCase();
  const listEl = document.getElementById('currency-list');
  if (!listEl) return;

  const items = listEl.querySelectorAll('li');
  items.forEach((li) => {
    const btn = li.querySelector('button[data-code]');
    if (!btn) return;
    const code = (btn.dataset.code || '').toLowerCase();
    const meta = getCurrencyMeta(btn.dataset.code);
    const name = meta ? meta.name.toLowerCase() : '';
    const matches = !query || code.includes(query) || name.includes(query);
    li.style.display = matches ? '' : 'none';
  });
}

// ─── Currency selection ───────────────────────────────────────────────────────

function onCurrencySelect(e) {
  const btn = e.target.closest('button[data-code]');
  if (!btn) return;
  const code = btn.dataset.code;
  if (!code) return;
  setManualCurrency(code);
  closeModal();
  // updateTriggers is called via the 'currency:changed' event listener
}

// ─── Modal open / close ───────────────────────────────────────────────────────

function openModal(triggerEl) {
  _lastTrigger = triggerEl || null;
  buildModal();
  populateModal();

  // Mark trigger as expanded
  if (_lastTrigger) {
    _lastTrigger.setAttribute('aria-expanded', 'true');
  }

  if (typeof _modal.showModal === 'function') {
    _modal.showModal();
  } else {
    _modal.setAttribute('open', '');
    _modal.classList.add('is-open');
  }

  // Focus search input
  requestAnimationFrame(() => {
    if (_searchInput) _searchInput.focus();
  });
}

function closeModal() {
  if (!_modal) return;

  if (typeof _modal.close === 'function') {
    _modal.close();
  } else {
    _modal.removeAttribute('open');
    _modal.classList.remove('is-open');
  }

  // Restore trigger aria state and focus
  if (_lastTrigger) {
    _lastTrigger.setAttribute('aria-expanded', 'false');
    try { _lastTrigger.focus(); } catch (_) {}
    _lastTrigger = null;
  }
}

// ─── Focus trap ───────────────────────────────────────────────────────────────

function getFocusable(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.closest('[hidden]') && el.offsetParent !== null);
}

function onModalKeydown(e) {
  if (e.key === 'Escape') {
    e.preventDefault();
    closeModal();
    return;
  }
  if (e.key === 'Tab') {
    const focusable = getFocusable(_modal);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
}

// ─── Trigger buttons ──────────────────────────────────────────────────────────

/**
 * Build a desktop currency trigger <button> that replaces .nav-currency-label spans.
 */
function buildTriggerButton(meta) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'currency-trigger';
  btn.setAttribute('aria-label', `Select currency: ${meta.name}`);
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.innerHTML = `
    <span class="currency-trigger-flag">${meta.flag}</span>
    <span class="currency-trigger-code">${meta.code}</span>
    ${chevronSVG()}
  `;
  btn.addEventListener('click', () => openModal(btn));
  return btn;
}

/**
 * Update all existing trigger buttons and the mobile button with new currency data.
 */
function updateTriggers(code) {
  const meta = getCurrencyMeta(code);
  if (!meta) return;

  // Desktop triggers
  document.querySelectorAll('.currency-trigger').forEach((btn) => {
    const flagEl = btn.querySelector('.currency-trigger-flag');
    const codeEl = btn.querySelector('.currency-trigger-code');
    if (flagEl) flagEl.textContent = meta.flag;
    if (codeEl) codeEl.textContent = meta.code;
    btn.setAttribute('aria-label', `Select currency: ${meta.name}`);
  });

  // Mobile trigger
  const mobileBtn = document.getElementById('mobile-currency-btn');
  if (mobileBtn) {
    const flagEl = mobileBtn.querySelector('.currency-trigger-flag');
    const codeEl = mobileBtn.querySelector('.currency-trigger-code');
    const nameEl = mobileBtn.querySelector('.currency-trigger-name');
    if (flagEl) flagEl.textContent = meta.flag;
    if (codeEl) codeEl.textContent = meta.code;
    if (nameEl) nameEl.textContent = meta.name;
  }

  // Any unreplaced .nav-currency-label elements (other pages)
  document.querySelectorAll('.nav-currency-label').forEach((el) => {
    el.textContent = `${meta.flag} ${meta.code}`;
  });
}

// ─── Init ─────────────────────────────────────────────────────────────────────

/**
 * Main entry point. Called from navbar.js after DOM is ready.
 */
export function initCurrencySelector() {
  const currentCode = getUserCurrency();
  const meta = getCurrencyMeta(currentCode) || getCurrencyMeta('GHS');

  // ── Desktop: replace .nav-currency-label spans with trigger buttons ──
  const labels = document.querySelectorAll('.nav-currency-label');
  labels.forEach((span) => {
    const btn = buildTriggerButton(meta);
    if (span.parentNode) {
      span.parentNode.replaceChild(btn, span);
    }
  });

  // ── Mobile: inject currency row into #mobile-drawer ──
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (mobileDrawer && !document.getElementById('mobile-currency-btn')) {
    const mobileLinks = mobileDrawer.querySelector('.mobile-drawer-links');
    const row = document.createElement('div');
    row.className = 'mobile-currency-row';
    row.innerHTML = `
      <button type="button" id="mobile-currency-btn" aria-haspopup="dialog">
        <span class="currency-trigger-flag">${meta.flag}</span>
        <span class="currency-trigger-code">${meta.code}</span>
        — <span class="currency-trigger-name">${meta.name}</span>
        ${chevronSVG()}
      </button>
    `;
    if (mobileLinks) {
      mobileDrawer.insertBefore(row, mobileLinks);
    } else {
      mobileDrawer.prepend(row);
    }
    document.getElementById('mobile-currency-btn').addEventListener('click', function () {
      openModal(this);
    });
  }

  // ── Build the modal DOM eagerly (but don't open it) ──
  buildModal();

  // ── Listen for currency changes (from any source) ──
  window.addEventListener('currency:changed', (e) => {
    if (e.detail && e.detail.currency) {
      updateTriggers(e.detail.currency);
    }
  });
}

export { updateTriggers, openModal, closeModal };

export default initCurrencySelector;
