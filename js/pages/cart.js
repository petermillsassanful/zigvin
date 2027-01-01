import { runPageInit } from '../core/page-safety.js';
import ZigvinStore, {
  getCart,
  getCartSubtotal,
  getCartCount,
  removeFromCart,
  updateQuantity,
  addToWishlist,
  getStorageItem,
  removeStorageItem,
  setStorageItem
} from '../core/store.js';
import { apiGet, apiPost } from '../core/api.js';
import { formatPrice } from '../core/utils.js';
import { getProductById } from '../data/products.js';
import { showToast } from '../components/toast.js';

const $ = (selector) => document.querySelector(selector);
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

let promoCode = (getStorageItem('zigvin_promo_code') || '').toUpperCase();
let validatedPromo = { valid: false, code: '', type: null, discount: 0, freeShipping: false, message: '' };
let validationByKey = new Map();
let publicConfig = { freeShippingThreshold: 5000, taxRate: 0.10 };
let hasCartStockIssue = false;

const lineKey = (id, variant) => `${id}::${String(variant || '')}`;
const countLabel = (count) => `${count} ${count === 1 ? 'item' : 'items'} in your cart`;

function getTotals() {
  const cart = getCart();
  const subtotal = getCartSubtotal();
  const discount = cart.reduce((sum, item) => sum + Math.max(0, (Number(item.originalPrice ?? item.price) - Number(item.price)) * Number(item.quantity)), 0);
  const promo = validatedPromo.valid ? Number(validatedPromo.discount) || 0 : 0;
  const discountedSubtotal = Math.max(0, subtotal - promo);
  const freeThreshold = Number(publicConfig.freeShippingThreshold ?? 5000);
  const freeShipping = Boolean(validatedPromo.valid && validatedPromo.freeShipping) || discountedSubtotal >= freeThreshold;
  const shippingText = freeShipping ? 'Free' : 'Calculated at checkout';
  const taxRate = Number(publicConfig.taxRate ?? 0.10);
  const tax = discountedSubtotal * taxRate;
  return {
    subtotal: subtotal + discount,
    discount,
    promo,
    shippingText,
    tax,
    total: discountedSubtotal + tax,
    saved: discount + promo
  };
}

function renderSummaryAndItems() {
  const cart = getCart();
  const empty = cart.length === 0;
  $('#cart-empty').hidden = !empty;
  $('#cart-layout').hidden = empty;
  $('#cart-subtitle').textContent = countLabel(getCartCount());
  if (empty) {
    removeStorageItem('zigvin_promo_code');
    promoCode = '';
    validatedPromo = { valid: false, code: '', type: null, discount: 0, freeShipping: false, message: '' };
    return;
  }

  hasCartStockIssue = false;
  $('#cart-items').innerHTML = cart.map((item) => {
    const itemTotal = Number(item.price) * Number(item.quantity);
    const was = Number(item.originalPrice) * Number(item.quantity);
    const variantText = item.variant ? `<p class="cart-item-variant">${escape(item.variant)}</p>` : '';
    const image = item.thumbnail || item.image || '';
    const vInfo = validationByKey.get(lineKey(item.id, item.variant));
    const maxAllowed = vInfo ? Math.max(1, Math.min(10, Number(vInfo.available) || 1)) : Math.min(10, Math.max(1, Number(item.stock) || 10));
    const stockNote = vInfo && !vInfo.valid && vInfo.message
      ? `<p class="form-error" style="margin-top:6px;">${escape(vInfo.message)}</p>`
      : '';
    if (vInfo && !vInfo.valid) {
      hasCartStockIssue = true;
    }

    return `<article class="cart-item" data-cart-item="${escape(item.id)}" data-cart-variant="${escape(item.variant || '')}">
      <a class="cart-item-image" href="product.html?id=${encodeURIComponent(item.id)}">
        <img src="${escape(image)}" alt="${escape(item.name)}" loading="lazy">
        <span class="cart-image-fallback" hidden>Z</span>
      </a>
      <div class="cart-item-info">
        <p class="cart-item-brand">${escape(item.brand || item.categoryLabel || 'ZIGVIN')}</p>
        <h2><a href="product.html?id=${encodeURIComponent(item.id)}">${escape(item.name)}</a></h2>
        ${variantText}
        <p class="cart-item-unit">${formatPrice(item.price)} each</p>
        ${stockNote}
        <div class="cart-item-links">
          <button type="button" data-save-item="${escape(item.id)}" data-save-variant="${escape(item.variant || '')}">Save for Later</button>
          <button type="button" class="cart-remove-btn" data-remove-item="${escape(item.id)}" data-remove-variant="${escape(item.variant || '')}" aria-label="Remove ${escape(item.name)} from cart">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
            <span>Remove</span>
          </button>
        </div>
      </div>
      <div class="cart-quantity" aria-label="Quantity">
        <button type="button" data-qty-minus="${escape(item.id)}" data-qty-variant="${escape(item.variant || '')}" aria-label="Decrease ${escape(item.name)} quantity" ${item.quantity <= 1 ? 'disabled' : ''}>−</button>
        <input type="number" min="1" max="${maxAllowed}" value="${Number(item.quantity)}" data-qty-input="${escape(item.id)}" data-qty-variant="${escape(item.variant || '')}" aria-label="Quantity for ${escape(item.name)}">
        <button type="button" data-qty-plus="${escape(item.id)}" data-qty-variant="${escape(item.variant || '')}" aria-label="Increase ${escape(item.name)} quantity" ${item.quantity >= maxAllowed ? 'disabled' : ''}>+</button>
      </div>
      <div class="cart-item-total">${item.originalPrice > item.price ? `<del>${formatPrice(was)}</del>` : ''}<strong>${formatPrice(itemTotal)}</strong></div>
    </article>`;
  }).join('');

  $('#promo-code').value = '';
  if (validatedPromo.valid) {
    const labelText = validatedPromo.type === 'free_shipping'
      ? 'Free standard shipping applied'
      : 'Promo discount applied';
    $('#promo-feedback').innerHTML = `<span class="promo-applied">${labelText}</span> <button type="button" id="remove-promo-btn" style="background:none;border:0;color:var(--color-text-muted);text-decoration:underline;cursor:pointer;font-size:12px;margin-left:6px;">Remove</button>`;
    $('#remove-promo-btn')?.addEventListener('click', () => applyPromoCode(''));
  } else if (promoCode && validatedPromo.message) {
    $('#promo-feedback').innerHTML = `<span class="form-error">${escape(validatedPromo.message)}</span>`;
  } else {
    $('#promo-feedback').textContent = '';
  }

  const totals = getTotals();
  $('#summary-subtotal').textContent = formatPrice(totals.subtotal);
  $('#summary-discount-row').hidden = totals.discount <= 0;
  $('#summary-discount').textContent = `−${formatPrice(totals.discount)}`;
  $('#summary-promo-row').hidden = totals.promo <= 0;
  $('#summary-promo').textContent = `−${formatPrice(totals.promo)}`;
  $('#summary-shipping').textContent = totals.shippingText;
  $('#summary-tax').textContent = formatPrice(totals.tax);
  $('#summary-total').textContent = formatPrice(totals.total);

  const savings = $('#savings-callout');
  savings.hidden = totals.saved <= 0;
  savings.textContent = totals.saved > 0 ? `You save ${formatPrice(totals.saved)} on this order` : '';

  $('#proceed-checkout').disabled = empty || hasCartStockIssue;
  $('#proceed-checkout').title = empty ? 'Add items first' : (hasCartStockIssue ? 'Adjust unavailable quantities before checkout' : '');
  bindItemControls();
}

async function syncCartWithServer() {
  const cart = getCart();
  if (!cart.length) return;

  const checkoutBtn = $('#proceed-checkout');
  if (checkoutBtn) checkoutBtn.disabled = true;

  try {
    const res = await apiPost('/api/cart/validate', {
      items: cart.map((item) => ({
        productId: item.id,
        variant: item.variant || '',
        quantity: Number(item.quantity) || 1
      }))
    });

    if (res?.lines && Array.isArray(res.lines)) {
      const nextMap = new Map();
      let priceChanged = false;
      const updatedCart = cart.map((item, idx) => {
        const line = res.lines[idx];
        if (!line) return item;
        nextMap.set(lineKey(item.id, item.variant), line);
        if (line.serverPrice > 0 && Number(item.price) !== Number(line.serverPrice)) {
          priceChanged = true;
          return { ...item, price: line.serverPrice };
        }
        return item;
      });
      validationByKey = nextMap;
      if (priceChanged) {
        ZigvinStore.saveCart(updatedCart);
      }
    }
  } catch {
    // Keep offline rendering if server is unreachable
  }

  if (promoCode) {
    await applyPromoCode(promoCode, { silent: true });
  } else {
    renderSummaryAndItems();
  }
}

async function applyPromoCode(codeInput, { silent = false } = {}) {
  const normalized = String(codeInput || '').trim().toUpperCase();
  if (!normalized) {
    promoCode = '';
    validatedPromo = { valid: false, code: '', type: null, discount: 0, freeShipping: false, message: '' };
    removeStorageItem('zigvin_promo_code');
    renderSummaryAndItems();
    return;
  }

  try {
    const subtotal = getCartSubtotal();
    const res = await apiPost('/api/promo/validate', { code: normalized, subtotal });
    if (res?.valid) {
      promoCode = res.code || normalized;
      validatedPromo = {
        valid: true,
        code: promoCode,
        type: res.type || null,
        discount: Number(res.discount) || 0,
        freeShipping: Boolean(res.freeShipping),
        message: 'Promo discount applied.'
      };
      setStorageItem('zigvin_promo_code', promoCode);
      if (!silent) showToast('Promo discount applied.', 'success');
    } else {
      promoCode = '';
      validatedPromo = {
        valid: false,
        code: '',
        type: null,
        discount: 0,
        freeShipping: false,
        message: res?.message || 'This code is not valid.'
      };
      removeStorageItem('zigvin_promo_code');
      if (!silent) showToast(validatedPromo.message, 'error');
    }
  } catch (err) {
    const msg = err.message || 'Could not validate promo code right now.';
    if (!silent) {
      promoCode = '';
      validatedPromo = {
        valid: false,
        code: '',
        type: null,
        discount: 0,
        freeShipping: false,
        message: msg
      };
      showToast(msg, 'error');
    }
  }
  renderSummaryAndItems();
}

function bindItemControls() {
  $('#cart-items').querySelectorAll('[data-remove-item]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.removeItem;
      const variant = button.dataset.removeVariant || '';
      removeFromCart(id, variant);
      showToast('Item removed.', 'success');
    });
  });

  $('#cart-items').querySelectorAll('[data-save-item]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.saveItem;
      const variant = button.dataset.saveVariant || '';
      const item = getCart().find((row) => row.id === id && String(row.variant || '') === variant);
      if (!item) return;
      addToWishlist(item);
      removeFromCart(item.id, item.variant);
      showToast('Saved to your wishlist.', 'success');
    });
  });

  $('#cart-items').querySelectorAll('[data-qty-input]').forEach((input) => {
    input.addEventListener('change', () => setItemQuantity(input.dataset.qtyInput, input.dataset.qtyVariant || '', input.value));
  });

  $('#cart-items').querySelectorAll('[data-qty-minus],[data-qty-plus]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.qtyMinus || button.dataset.qtyPlus;
      const variant = button.dataset.qtyVariant || '';
      const item = getCart().find((row) => row.id === id && String(row.variant || '') === variant);
      if (item) {
        setItemQuantity(id, variant, Number(item.quantity) + (button.dataset.qtyPlus ? 1 : -1));
      }
    });
  });

  $('#cart-items').querySelectorAll('.cart-item-image img').forEach((img) => {
    img.addEventListener('error', () => {
      img.hidden = true;
      img.nextElementSibling.hidden = false;
    }, { once: true });
  });
}

function setItemQuantity(id, variant, value) {
  const item = getCart().find((row) => row.id === id && String(row.variant || '') === variant);
  if (!item) return;
  const catalogProduct = getProductById(id);
  const vInfo = validationByKey.get(lineKey(id, variant));
  const stockCap = vInfo ? Number(vInfo.available) : Number(catalogProduct?.stock || item.stock || 10);
  const maximum = Math.max(1, Math.min(10, stockCap || 10));
  updateQuantity(id, item.variant, Math.max(1, Math.min(maximum, Math.floor(Number(value) || 1))));
}

async function init() {
  try {
    const notice = sessionStorage.getItem('zigvin_cart_notice');
    if (notice) {
      sessionStorage.removeItem('zigvin_cart_notice');
      showToast(notice, 'error');
      const feedback = $('#promo-feedback');
      if (feedback) {
        feedback.innerHTML = `<span class="form-error">${escape(notice)}</span>`;
      }
    }
  } catch {}

  renderSummaryAndItems();

  try {
    const cfg = await apiGet('/api/config/public');
    if (cfg?.success) {
      publicConfig = cfg;
    }
  } catch {
    // Default threshold and tax rate apply when API is offline
  }

  await syncCartWithServer();

  window.addEventListener('cart:updated', () => {
    syncCartWithServer();
  });
  window.addEventListener('currency:changed', renderSummaryAndItems);

  $('#update-cart').addEventListener('click', () => {
    [...document.querySelectorAll('[data-qty-input]')].forEach((input) => {
      setItemQuantity(input.dataset.qtyInput, input.dataset.qtyVariant || '', input.value);
    });
    showToast('Cart updated.', 'success');
  });

  $('#proceed-checkout').addEventListener('click', () => {
    if (getCartCount() && !hasCartStockIssue) {
      location.href = 'checkout.html';
    }
  });

  $('#promo-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const rawCode = $('#promo-code').value.trim().toUpperCase();
    await applyPromoCode(rawCode);
  });
}

runPageInit('cart', init);
