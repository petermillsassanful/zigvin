import { runPageInit } from '../core/page-safety.js';
import ZigvinStore, { clearStoredData, getStorageItem, setStorageItem } from '../core/store.js';
import { apiGet, apiPut, apiDelete } from '../core/api.js';
import { formatPrice, formatDate, getUserCurrency, setUserCurrency } from '../core/utils.js';
import { getProductById } from '../data/products.js';
import { renderProductCard, initProductImageFallbacks, syncCardStock } from '../components/product-card.js';
import { showToast } from '../components/toast.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const modalFocus = new WeakMap();
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeParse = (key, fallback) => { try { const value = JSON.parse(getStorageItem(key) || JSON.stringify(fallback)); return value ?? fallback; } catch { return fallback; } };

let serverOrders = [];

function currentUser() {
  return ZigvinStore.getUser() || {};
}

function setPanel(panel) {
  const key = ['orders', 'wishlist', 'addresses', 'profile', 'settings'].includes(panel) ? panel : 'orders';
  $$('[data-account-content]').forEach((node) => {
    const active = node.dataset.accountContent === key;
    node.hidden = !active;
    node.classList.toggle('is-active', active);
  });
  $$('[data-account-panel]').forEach((link) => {
    const active = link.dataset.accountPanel === key;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (key === 'settings' && location.hash === '#settings' && document.activeElement?.dataset.settingsFocus === 'notifications') {
    $('#notifications').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderUser() {
  const user = currentUser();
  $('#account-name').textContent = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'ZIGVIN Member';
  $('#account-email').textContent = user.email || '';
  $('#account-avatar').textContent = `${user.firstName?.[0] || 'Z'}${user.lastName?.[0] || ''}`.toUpperCase();
  const date = user.createdAt ? new Date(user.createdAt) : null;
  $('#account-member-since').textContent = date && !Number.isNaN(date.getTime())
    ? `Member since ${new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(date)}`
    : 'ZIGVIN member';
}

function readOrders() {
  const localUnsynced = safeParse('zigvin_orders', []).filter((o) => o && o.unsynced);
  if (!localUnsynced.length) return serverOrders;
  const knownIds = new Set(serverOrders.map((o) => o.orderId));
  return [...serverOrders, ...localUnsynced.filter((o) => !knownIds.has(o.orderId))];
}

async function loadOrders() {
  try {
    const data = await apiGet('/api/orders/mine');
    serverOrders = Array.isArray(data?.orders) ? data.orders : [];
  } catch {
    serverOrders = safeParse('zigvin_orders', []).filter((o) => o && !o.unsynced);
  }
  renderOrders($('[data-order-filter].is-active')?.dataset.orderFilter || 'All');
}

function itemCount(order) {
  return (order.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

function statusClass(status) {
  return ({ Processing: 'warning', Shipped: 'info', Delivered: 'success', Cancelled: 'out' })[status] || 'info';
}

function renderOrders(filter = 'All') {
  const orders = readOrders();
  const activeOrders = orders.filter((order) => String(order.status || '').toLowerCase() !== 'cancelled');
  $('#stat-orders').textContent = String(orders.length);
  $('#stat-spent').textContent = formatPrice(activeOrders.reduce((sum, order) => sum + (Number(order.total) || 0), 0));
  $('#stat-items').textContent = String(activeOrders.reduce((sum, order) => sum + itemCount(order), 0));
  const visible = filter === 'All' ? orders : orders.filter((order) => order.status === filter);
  const list = $('#account-orders-list');

  if (!orders.length) {
    list.innerHTML = '<div class="account-empty"><div class="empty-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8.5 12 13 3 8.5M3 8.5 12 4l9 4.5M3 8.5v9l9 4.5 9-4.5v-9M12 13v9"/></svg></div><h2>No orders yet</h2><p>When you make a purchase, your orders will appear here.</p><a class="btn btn-primary" href="shop.html">Start Shopping</a></div>';
    return;
  }
  if (!visible.length) {
    list.innerHTML = `<div class="account-empty"><h2>No ${esc(filter.toLowerCase())} orders</h2><p>Try another order filter.</p></div>`;
    return;
  }

  list.innerHTML = visible.map((order) => {
    const items = order.items || [];
    const thumbs = items.slice(0, 4).map((item) => `<span class="order-thumb"><img src="${esc(item.thumbnail || item.image || '')}" alt="" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>Z</span></span>`).join('');
    const extra = items.length > 4 ? `<span class="order-thumb order-more">+${items.length - 4}</span>` : '';
    const tracking = order.trackingNumber || '';
    const syncNote = order.unsynced ? ' · Unsynced' : '';
    return `<article class="order-card status-${statusClass(order.status)}"><div class="order-card-top"><div><strong>${esc(order.orderId)}</strong><span>${formatDate(order.date || order.createdAt) || 'Date unavailable'}${syncNote}</span></div><span class="badge badge-${statusClass(order.status)}">${esc(order.status || 'Processing')}</span></div><div class="order-items-preview"><div class="order-thumbnails">${thumbs}${extra}</div><p>${itemCount(order)} ${itemCount(order) === 1 ? 'item' : 'items'} <span aria-hidden="true">·</span> Total: <strong>${formatPrice(order.total || 0)}</strong></p></div><div class="order-card-actions"><button class="btn btn-outline btn-sm" type="button" data-view-order="${esc(order.orderId)}">View Details</button>${tracking ? `<a class="btn btn-ghost btn-sm" href="track-order.html?tracking=${encodeURIComponent(tracking)}">Track Order</a>` : `<button class="btn btn-ghost btn-sm" type="button" data-track-order="${esc(order.orderId)}">Track Order</button>`}</div></article>`;
  }).join('');

  $$('[data-view-order],[data-track-order]', list).forEach((button) => {
    button.addEventListener('click', () => openOrderModal(button.dataset.viewOrder || button.dataset.trackOrder));
  });
}

function openOrderModal(id) {
  const order = readOrders().find((entry) => entry.orderId === id);
  if (!order) return;
  const status = statusClass(order.status);
  const address = order.shippingAddress || order.shipping || {};
  const delivery = order.delivery || {};
  const rows = (order.items || []).map((item) => `<article class="order-detail-item"><img src="${esc(item.thumbnail || item.image || '')}" alt="" loading="lazy"><div><strong>${esc(item.name)}</strong><span>${esc(item.variant || 'Standard')} · Qty ${Number(item.quantity) || 0}</span></div><strong>${formatPrice(Number(item.price ?? item.unitPrice ?? 0) * Number(item.quantity || 0))}</strong></article>`).join('');
  const placed = formatDate(order.date || order.createdAt) || 'Recently';
  const steps = ['Order Placed', 'Payment Confirmed', 'Processing', 'Shipped', 'Delivered'];
  const current = order.status === 'Cancelled' ? -1 : Math.max(2, steps.indexOf(order.status));
  const deliveryLabel = delivery.label || ({ standard: 'Standard Delivery', express: 'Express Delivery', 'next-day': 'Next Day Delivery' })[order.deliveryMethod] || 'Standard Delivery';
  const shippingFee = Number(delivery.cost ?? order.shippingCost ?? order.shipping ?? 0);

  $('#order-modal-content').innerHTML = `<div class="order-detail-heading"><div><strong>${esc(order.orderId)}</strong><span>${placed}${order.trackingNumber ? ` · ${esc(order.trackingNumber)}` : ''}</span></div><span class="badge badge-${status}">${esc(order.status || 'Processing')}</span></div><div class="order-detail-items">${rows}</div><div class="order-detail-columns"><section><h3>Shipping address</h3><p>${esc(address.firstName || address.fullName || order.customerName || '')} ${esc(address.lastName || '')}<br>${esc(address.street || '')} ${esc(address.apartment || '')}<br>${esc(address.city || '')}, ${esc(address.region || '')} ${esc(address.postal || '')}<br>${esc(address.country || '')}<br>${esc(address.phone || '')}</p></section><section><h3>Delivery method</h3><p>${esc(deliveryLabel)}<br>${esc(order.estimatedDelivery || delivery.estimatedDays || 'Delivery details sent by email')}</p></section></div><div class="order-detail-totals"><div><span>Subtotal</span><strong>${formatPrice(order.subtotal ?? (order.items || []).reduce((sum, item) => sum + Number(item.price ?? item.unitPrice ?? 0) * Number(item.quantity || 0), 0))}</strong></div>${Number(order.discount) > 0 ? `<div><span>Discount</span><strong>−${formatPrice(order.discount)}</strong></div>` : ''}${Number(order.promoDiscount) > 0 ? `<div><span>Promo discount</span><strong>−${formatPrice(order.promoDiscount)}</strong></div>` : ''}<div><span>Shipping</span><strong>${shippingFee ? formatPrice(shippingFee) : 'Free'}</strong></div><div><span>Tax</span><strong>${formatPrice(order.tax || 0)}</strong></div><div class="detail-total"><span>Total</span><strong>${formatPrice(order.total || 0)}</strong></div></div><ol class="order-timeline">${steps.map((label, index) => `<li class="${index <= current ? 'is-complete' : ''}"><span>${index < current ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>' : String(index + 1)}</span><div><strong>${label}</strong>${index === 0 ? `<small>${placed}</small>` : ''}</div></li>`).join('')}</ol>`;
  showModal($('#order-details-modal'), document.activeElement);
}

function renderWishlist() {
  const saved = ZigvinStore.getWishlist();
  const grid = $('#account-wishlist-grid');
  $('#wishlist-subheading').textContent = `${saved.length} saved ${saved.length === 1 ? 'item' : 'items'}`;
  $('#wishlist-empty').hidden = saved.length > 0;
  grid.hidden = saved.length === 0;
  if (!saved.length) { grid.replaceChildren(); return; }
  grid.innerHTML = saved.map((item) => renderProductCard(getProductById(item.id) || item)).join('');
  $$('.product-card', grid).forEach((card) => {
    card.querySelector('.product-card-actions')?.remove();
    const footer = card.querySelector('.product-card-footer');
    if (footer) footer.innerHTML = `<div class="wishlist-card-actions"><button class="btn btn-primary btn-block" type="button" data-move-to-cart="${esc(card.dataset.id)}">Move to Cart</button><button class="btn btn-ghost btn-block" type="button" data-remove-wishlist="${esc(card.dataset.id)}">Remove from Wishlist</button></div>`;
  });
  initProductImageFallbacks(grid);
  syncCardStock(grid);
  $$('[data-move-to-cart]', grid).forEach((button) => button.addEventListener('click', () => {
    const product = getProductById(button.dataset.moveToCart) || saved.find((item) => item.id === button.dataset.moveToCart);
    if (!product) return;
    ZigvinStore.addToCart(product, 1, '');
    ZigvinStore.removeFromWishlist(product.id);
    showToast('Moved to cart.', 'success');
  }));
  $$('[data-remove-wishlist]', grid).forEach((button) => button.addEventListener('click', () => {
    ZigvinStore.removeFromWishlist(button.dataset.removeWishlist);
    showToast('Removed from your wishlist.', 'success');
  }));
}

function getAddresses() {
  const stored = getStorageItem('zigvin_addresses');
  if (stored !== null) {
    const addresses = safeParse('zigvin_addresses', []);
    return Array.isArray(addresses) ? addresses : [];
  }
  const saved = safeParse('zigvin_saved_address', null);
  const addresses = saved ? [{ id: 'address-checkout', fullName: `${saved.firstName || ''} ${saved.lastName || ''}`.trim(), phone: saved.phone || '', street: saved.street || '', apartment: saved.apartment || '', city: saved.city || '', region: saved.region || '', postal: saved.postal || '', country: saved.country || 'Ghana', isDefault: true }] : [];
  setStorageItem('zigvin_addresses', JSON.stringify(addresses));
  return addresses;
}

function renderAddresses() {
  const addresses = getAddresses();
  const grid = $('#address-list');
  $('#address-empty').hidden = addresses.length > 0;
  if (!addresses.length) { grid.replaceChildren(); return; }
  grid.innerHTML = addresses.map((address) => `<article class="address-card" data-address-card="${esc(address.id)}">${address.isDefault ? '<span class="badge badge-success">Default</span>' : ''}<h2>${esc(address.fullName)}</h2><p>${esc(address.street)}${address.apartment ? `<br>${esc(address.apartment)}` : ''}<br>${esc(address.city)}, ${esc(address.region)} ${esc(address.postal)}<br>${esc(address.country)}<br>${esc(address.phone)}</p><div class="address-actions"><button type="button" data-edit-address="${esc(address.id)}">Edit</button><button type="button" data-delete-address="${esc(address.id)}">Delete</button>${!address.isDefault ? `<button type="button" data-default-address="${esc(address.id)}">Set as Default</button>` : ''}</div></article>`).join('');
  $$('[data-edit-address]', grid).forEach((button) => button.addEventListener('click', () => editAddress(button.dataset.editAddress)));
  $$('[data-delete-address]', grid).forEach((button) => button.addEventListener('click', () => deleteAddress(button.dataset.deleteAddress)));
  $$('[data-default-address]', grid).forEach((button) => button.addEventListener('click', () => setDefaultAddress(button.dataset.defaultAddress)));
}

function setAddressFields(address = {}) {
  $('#address-edit-id').value = address.id || '';
  $('#address-name').value = address.fullName || '';
  $('#address-phone').value = address.phone || '';
  $('#address-street').value = address.street || '';
  $('#address-apartment').value = address.apartment || '';
  $('#address-city').value = address.city || '';
  $('#address-region').value = address.region || '';
  $('#address-postal').value = address.postal || '';
  $('#address-country').value = address.country || 'Ghana';
  $('#address-default').checked = Boolean(address.isDefault);
  $('#address-modal-title').textContent = address.id ? 'Edit address' : 'Add address';
}

function editAddress(id) {
  const address = getAddresses().find((item) => item.id === id);
  if (address) { setAddressFields(address); showModal($('#address-modal'), $('#add-address')); }
}

function deleteAddress(id) {
  const addresses = getAddresses().filter((item) => item.id !== id);
  if (addresses.length && !addresses.some((item) => item.isDefault)) addresses[0].isDefault = true;
  setStorageItem('zigvin_addresses', JSON.stringify(addresses));
  renderAddresses();
  showToast('Address deleted.', 'success');
}

function setDefaultAddress(id) {
  const addresses = getAddresses().map((item) => ({ ...item, isDefault: item.id === id }));
  setStorageItem('zigvin_addresses', JSON.stringify(addresses));
  renderAddresses();
  showToast('Default address updated.', 'success');
}

function renderProfile() {
  const user = currentUser();
  $('#profile-first').value = user.firstName || '';
  $('#profile-last').value = user.lastName || '';
  $('#profile-email').value = user.email || '';
  $('#profile-phone').value = user.phone || '';
  if ($('#profile-dob')) $('#profile-dob').value = user.dob || '';
  if ($('#profile-gender')) $('#profile-gender').value = user.gender || 'Prefer not to say';
}

function setStrength(password, fill, label) {
  let level = 0, text = 'Enter a password', color = 'weak';
  if (password.length) {
    level = password.length < 8 ? 1 : 2;
    text = password.length < 8 ? 'Too short' : 'Fair';
    color = password.length < 8 ? 'weak' : 'fair';
    if (password.length >= 8 && /\d/.test(password)) { level = 3; text = 'Good'; color = 'good'; }
    if (password.length >= 10 && /\d/.test(password) && /[^a-zA-Z0-9]/.test(password)) { level = 4; text = 'Strong'; color = 'strong'; }
  }
  fill.style.width = `${level * 25}%`;
  fill.dataset.level = color;
  label.querySelector('span').textContent = text;
  label.querySelector('span').dataset.level = color;
}

function showModal(modal, returnFocus) {
  modalFocus.set(modal, returnFocus || document.activeElement);
  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
  modal.querySelector('button,input')?.focus();
  document.body.classList.add('modal-open');
}

function closeModal(modal) {
  modal.classList.remove('active');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  modalFocus.get(modal)?.focus?.();
}

async function init() {
  await ZigvinStore.refreshUser();
  if (!ZigvinStore.isLoggedIn()) {
    location.replace('login.html?redirect=account.html');
    return;
  }

  renderUser();
  renderProfile();
  renderWishlist();
  renderAddresses();
  setPanel(location.hash.slice(1) || 'orders');
  await loadOrders();

  window.addEventListener('hashchange', () => setPanel(location.hash.slice(1) || 'orders'));
  window.addEventListener('wishlist:updated', renderWishlist);

  $$('[data-account-panel]').forEach((link) => link.addEventListener('click', () => {
    const key = link.dataset.accountPanel;
    if (key === 'settings' && link.dataset.settingsFocus) {
      requestAnimationFrame(() => $('#notifications').scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }));

  $$('[data-order-filter]').forEach((button) => button.addEventListener('click', () => {
    $$('[data-order-filter]').forEach((tab) => tab.classList.toggle('is-active', tab === button));
    renderOrders(button.dataset.orderFilter);
  }));

  $('#sign-out').addEventListener('click', async () => {
    await ZigvinStore.logout();
    showToast('Signed out.', 'success');
    window.setTimeout(() => { location.href = 'index.html'; }, 500);
  });

  $('#profile-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const firstName = $('#profile-first').value.trim();
    const lastName = $('#profile-last').value.trim();
    const phone = $('#profile-phone').value.trim();
    if (!firstName || !lastName) {
      showToast('Enter your first and last name.', 'error');
      return;
    }

    try {
      const data = await apiPut('/api/auth/profile', { firstName, lastName, phone });
      ZigvinStore.setUser(data.user);
      window.dispatchEvent(new CustomEvent('user:login', { detail: ZigvinStore.getUser() }));
      renderUser();
      showToast('Account details saved.', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to update account details.', 'error');
    }
  });

  const fill = $('#account-strength-fill');
  const label = $('#account-strength-label');
  $('#new-password').addEventListener('input', () => setStrength($('#new-password').value, fill, label));

  $('#password-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const current = $('#current-password');
    const next = $('#new-password');
    const confirm = $('#confirm-new-password');
    [current, next, confirm].forEach((input) => input.removeAttribute('aria-invalid'));

    if (!current.value) {
      current.setAttribute('aria-invalid', 'true');
      showToast('Enter your current password.', 'error');
      current.focus();
      return;
    }
    if (next.value.length < 8) {
      next.setAttribute('aria-invalid', 'true');
      showToast('Password must be at least 8 characters.', 'error');
      next.focus();
      return;
    }
    if (next.value !== confirm.value) {
      confirm.setAttribute('aria-invalid', 'true');
      showToast('New passwords do not match.', 'error');
      confirm.focus();
      return;
    }

    try {
      await apiPut('/api/auth/password', {
        currentPassword: current.value,
        newPassword: next.value
      });
      $('#password-form').reset();
      setStrength('', fill, label);
      showToast('Password updated.', 'success');
    } catch (err) {
      if (err.status === 400) {
        current.setAttribute('aria-invalid', 'true');
        current.focus();
      }
      showToast(err.message || 'Unable to update password.', 'error');
    }
  });

  const defaultOnPrefs = ['orderUpdates', 'securityAlerts'];
  const user = currentUser();
  $$('[data-setting]').forEach((input) => {
    const key = input.dataset.setting;
    if (key === 'orderUpdates') {
      input.checked = user?.notifyOrderUpdates !== undefined ? Boolean(user.notifyOrderUpdates) : true;
      input.addEventListener('change', async () => {
        const nextVal = input.checked;
        input.disabled = true;
        try {
          const res = await apiPut('/api/auth/preferences', { orderUpdates: nextVal });
          if (res?.user) {
            ZigvinStore.setUser(res.user);
          }
          showToast(nextVal ? 'Order status updates enabled.' : 'Order status updates turned off.', 'success');
        } catch (err) {
          input.checked = !nextVal;
          showToast(err.message || 'Could not update preference. Please try again.', 'error');
        } finally {
          input.disabled = false;
        }
      });
      return;
    }

    const saved = safeParse('zigvin_preferences', {});
    const isOn = saved[key] !== undefined ? Boolean(saved[key]) : defaultOnPrefs.includes(key);
    input.checked = isOn;
    input.addEventListener('change', () => {
      const prefs = safeParse('zigvin_preferences', {});
      prefs[key] = input.checked;
      setStorageItem('zigvin_preferences', JSON.stringify(prefs));
      showToast(input.checked ? 'Notification enabled.' : 'Notification disabled.', 'success');
    });
  });

  const currencySelect = $('#pref-currency') || $('#currency-select');
  if (currencySelect) {
    currencySelect.value = getUserCurrency();
    currencySelect.addEventListener('change', (e) => {
      const newCurrency = e.target.value;
      setUserCurrency(newCurrency);
      showToast(`Currency updated to ${newCurrency}.`, 'success');
    });
  }

  window.addEventListener('currency:changed', () => {
    try {
      renderOrders();
      if (currencySelect) currencySelect.value = getUserCurrency();
    } catch (_) {}
  });

  if ($('#pref-language')) {
    $('#pref-language').addEventListener('change', () => {
      const prefs = safeParse('zigvin_preferences', {});
      prefs.language = $('#pref-language').value;
      setStorageItem('zigvin_preferences', JSON.stringify(prefs));
    });
  }

  $('#delete-account').addEventListener('click', () => showModal($('#delete-modal'), $('#delete-account')));
  $('#confirm-delete').addEventListener('click', async () => {
    try {
      await apiDelete('/api/auth/account');
    } catch {
      // Clear local session data even if server is offline
    }
    clearStoredData();
    ZigvinStore.clearUser();
    window.dispatchEvent(new CustomEvent('user:logout'));
    showToast('Account deleted.', 'success');
    window.setTimeout(() => { location.href = 'index.html'; }, 700);
  });

  $('#add-address').addEventListener('click', () => { setAddressFields(); showModal($('#address-modal'), $('#add-address')); });
  $('#address-form').addEventListener('submit', (event) => {
    event.preventDefault();
    let addresses = getAddresses();
    const id = $('#address-edit-id').value || `addr-${Date.now()}`;
    const isDefault = $('#address-default').checked || !addresses.length;
    addresses = addresses.map((item) => ({ ...item, isDefault: isDefault ? false : item.isDefault }));
    const address = { id, fullName: $('#address-name').value.trim(), phone: $('#address-phone').value.trim(), street: $('#address-street').value.trim(), apartment: $('#address-apartment').value.trim(), city: $('#address-city').value.trim(), region: $('#address-region').value.trim(), postal: $('#address-postal').value.trim(), country: $('#address-country').value.trim(), isDefault };
    const index = addresses.findIndex((item) => item.id === id);
    if (index >= 0) addresses[index] = address;
    else addresses.push(address);
    setStorageItem('zigvin_addresses', JSON.stringify(addresses));
    closeModal($('#address-modal'));
    renderAddresses();
    showToast('Address saved.', 'success');
  });

  $$('.account-modal').forEach((modal) => {
    modal.querySelectorAll('[data-close-modal]').forEach((button) => button.addEventListener('click', () => closeModal(modal)));
    modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(modal); });
  });

  document.addEventListener('keydown', (event) => {
    const modal = $('.account-modal.active');
    if (!modal) return;
    if (event.key === 'Escape') { closeModal(modal); return; }
    if (event.key === 'Tab') {
      const focusable = $$('button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href]', modal).filter((node) => node.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
}

runPageInit('account', init);
