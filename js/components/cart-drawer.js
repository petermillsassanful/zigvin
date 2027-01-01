import { getCart, getCartCount, getCartSubtotal, saveCart, removeFromCart, updateQuantity } from '../core/store.js';
import { apiPost } from '../core/api.js';
import { formatPrice } from '../core/utils.js';
import { showToast } from './toast.js';

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const lineKey = (id, variant) => `${id}::${String(variant || '')}`;

export const initCartDrawer = () => {
  const drawer = document.querySelector('#cart-drawer');
  const overlay = document.querySelector('#cart-drawer-overlay');
  if (!drawer || !overlay) return;

  let lastFocus = null;
  let validationByKey = new Map();
  let allValid = true;
  let isValidating = false;

  const render = () => {
    const cart = getCart();
    const count = getCartCount();
    const subtotal = getCartSubtotal();
    let hasInvalid = false;

    const itemsHtml = cart.length
      ? cart.map((item) => {
          const vInfo = validationByKey.get(lineKey(item.id, item.variant));
          const maxStock = vInfo ? Math.max(1, Math.min(10, Number(vInfo.available) || 1)) : Math.min(10, Math.max(1, Number(item.stock) || 10));
          const msgHtml = vInfo && !vInfo.valid && vInfo.message
            ? `<p class="form-error" style="margin:4px 0 0;font-size:12px;">${escape(vInfo.message)}</p>`
            : '';
          if (vInfo && !vInfo.valid) hasInvalid = true;

          return `<article class="drawer-item">
            <a class="drawer-item-image" href="product.html?id=${encodeURIComponent(item.id)}" data-drawer-product>
              <img src="${escape(item.thumbnail || item.image || '')}" alt="${escape(item.name)}" loading="lazy">
              <span hidden>Z</span>
            </a>
            <div class="drawer-item-copy">
              <p class="drawer-item-brand">${escape(item.brand || item.categoryLabel || 'ZIGVIN')}</p>
              <a class="drawer-item-name" href="product.html?id=${encodeURIComponent(item.id)}" data-drawer-product>${escape(item.name)}</a>
              ${item.variant ? `<p class="drawer-item-variant">${escape(item.variant)}</p>` : ''}
              ${msgHtml}
              <div class="drawer-quantity">
                <button type="button" data-qty-change="-1" data-item-id="${escape(item.id)}" data-variant="${escape(item.variant || '')}" aria-label="Decrease ${escape(item.name)} quantity" ${item.quantity <= 1 ? 'disabled' : ''}>−</button>
                <span>${Number(item.quantity) || 1}</span>
                <button type="button" data-qty-change="1" data-item-id="${escape(item.id)}" data-variant="${escape(item.variant || '')}" aria-label="Increase ${escape(item.name)} quantity" ${item.quantity >= maxStock ? 'disabled' : ''}>+</button>
              </div>
            </div>
            <div class="drawer-item-total">
              <strong>${formatPrice(Number(item.price) * Number(item.quantity))}</strong>
              <button class="drawer-remove" type="button" data-remove-item="${escape(item.id)}" data-variant="${escape(item.variant || '')}" aria-label="Remove ${escape(item.name)} from cart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg><span>Remove</span></button>
            </div>
          </article>`;
        }).join('')
      : `<div class="drawer-empty">
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 8h6l5 25h22l5-18H13M20 39a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm14 0a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"/></svg>
          <h3>Your cart is empty</h3>
          <p>Add items to get started.</p>
          <a class="btn btn-primary" href="shop.html">Browse Products</a>
        </div>`;

    const checkoutBlocked = isValidating || !allValid || hasInvalid;
    const checkoutControl = checkoutBlocked
      ? `<button type="button" class="btn btn-primary btn-block" disabled title="Adjust unavailable quantities in your cart">Checkout</button>`
      : `<a href="checkout.html" class="btn btn-primary btn-block" data-drawer-navigate>Checkout</a>`;

    drawer.innerHTML = `<header class="cart-drawer-header">
        <div class="cart-drawer-title"><h2 id="cart-drawer-title">Cart</h2><span class="cart-drawer-count">${count} ${count === 1 ? 'item' : 'items'}</span></div>
        <button type="button" class="cart-drawer-close" data-cart-close aria-label="Close cart">×</button>
      </header>
      <div class="cart-drawer-body">${itemsHtml}</div>
      ${cart.length ? `<footer class="cart-drawer-footer">
        <div class="drawer-subtotal"><span>Subtotal (${count} ${count === 1 ? 'item' : 'items'})</span><strong>${formatPrice(subtotal)}</strong></div>
        <p class="drawer-shipping-note ${subtotal >= 5000 ? 'is-unlocked' : ''}">${subtotal >= 5000 ? 'Free shipping applied' : `Add ${formatPrice(5000 - subtotal)} more for free shipping`}</p>
        ${subtotal < 5000 ? `<div class="drawer-progress" role="progressbar" aria-label="Free shipping progress" aria-valuemin="0" aria-valuemax="5000" aria-valuenow="${Math.min(5000, subtotal)}"><span class="drawer-progress-fill" style="width:${Math.min(100, subtotal / 5000 * 100)}%"></span></div>` : ''}
        <a href="cart.html" class="btn btn-outline btn-block" data-drawer-navigate>View Cart</a>
        ${checkoutControl}
      </footer>` : ''}`;

    drawer.querySelectorAll('[data-qty-change]').forEach((button) => button.addEventListener('click', () => {
      const item = getCart().find((row) => row.id === button.dataset.itemId && String(row.variant || '') === button.dataset.variant);
      if (!item) return;
      const vInfo = validationByKey.get(lineKey(item.id, item.variant));
      const maxStock = vInfo ? Math.max(1, Math.min(10, Number(vInfo.available) || 1)) : Math.min(10, Math.max(1, Number(item.stock) || 10));
      updateQuantity(item.id, item.variant, Math.max(1, Math.min(maxStock, item.quantity + Number(button.dataset.qtyChange))));
    }));
    drawer.querySelectorAll('[data-remove-item]').forEach((button) => button.addEventListener('click', () => {
      removeFromCart(button.dataset.removeItem, button.dataset.variant);
      showToast('Item removed.', 'success');
    }));
    drawer.querySelectorAll('[data-drawer-product],[data-drawer-navigate]').forEach((link) => link.addEventListener('click', () => close()));
    drawer.querySelector('[data-cart-close]')?.addEventListener('click', () => close());
    drawer.querySelectorAll('.drawer-item-image img').forEach((img) => img.addEventListener('error', () => { img.hidden = true; img.nextElementSibling.hidden = false; }, { once: true }));
  };

  const validateDrawerCart = async () => {
    const cart = getCart();
    if (!cart.length) {
      validationByKey = new Map();
      allValid = true;
      render();
      return;
    }

    isValidating = true;
    render();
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
        allValid = Boolean(res.allValid);
        if (priceChanged) {
          saveCart(updatedCart);
        }
      }
    } catch {
      // Allow drawer navigation when API is temporarily unreachable; checkout validates before order placement
      allValid = true;
    } finally {
      isValidating = false;
      render();
    }
  };

  const cartLink = document.querySelector('.cart-action');
  cartLink?.setAttribute('aria-controls', 'cart-drawer');
  cartLink?.setAttribute('aria-haspopup', 'dialog');
  cartLink?.setAttribute('aria-expanded', 'false');

  function open() {
    lastFocus = document.activeElement;
    render();
    drawer.classList.add('open', 'is-open');
    overlay.classList.add('open', 'is-open');
    drawer.setAttribute('aria-hidden', 'false');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-hidden', 'false');
    cartLink?.setAttribute('aria-expanded', 'true');
    document.body.classList.add('drawer-open');
    drawer.querySelector('[data-cart-close]')?.focus();
    validateDrawerCart();
  }

  function close() {
    if (!drawer.classList.contains('open') && !drawer.classList.contains('is-open')) return;
    drawer.classList.remove('open', 'is-open');
    overlay.classList.remove('open', 'is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.removeAttribute('aria-modal');
    overlay.setAttribute('aria-hidden', 'true');
    cartLink?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('drawer-open');
    lastFocus?.focus?.();
  }

  cartLink?.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    open();
  });
  overlay.addEventListener('click', close);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && (drawer.classList.contains('open') || drawer.classList.contains('is-open'))) { close(); return; }
    if (event.key === 'Tab' && (drawer.classList.contains('open') || drawer.classList.contains('is-open'))) {
      const focusable = [...drawer.querySelectorAll('a[href],button:not([disabled])')];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  window.addEventListener('cart:updated', () => {
    validateDrawerCart();
  });
  window.addEventListener('currency:changed', () => { render(); });

  validateDrawerCart();
  return { open, close, render };
};

export default initCartDrawer;
