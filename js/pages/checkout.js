import { runPageInit } from '../core/page-safety.js';
import ZigvinStore, { getCart, getStorageItem, removeStorageItem, setStorageItem } from '../core/store.js';
import { apiGet, apiPost } from '../core/api.js';
import { ALL_COUNTRIES, COUNTRY_REGIONS, GHANA_DEFAULT_CITIES } from '../data/regions.js';
import { formatPrice, getUserCurrency } from '../core/utils.js';
import { showToast } from '../components/toast.js';

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let promoCode = (getStorageItem('zigvin_promo_code') || '').toUpperCase();
let promoState = { valid: false, discount: 0, freeShipping: false, type: null, message: '' };
let regionsList = [];
let publicConfig = {
  freeShippingThreshold: 500,
  taxRate: 0.10,
  enabledPaymentMethods: ['bank_transfer', 'pay_on_delivery'],
  holdHours: 24,
  bankDetails: null
};
let deliveryQuote = null;
let activeStep = 1;
let selectedDelivery = 'standard';
let paymentMethod = 'bank_transfer';
let address = {};

const PAYMENT_LABELS = {
  paystack: 'Card / Mobile Money (Paystack)',
  bank_transfer: 'Bank Transfer',
  pay_on_delivery: 'Pay on Delivery',
  card: 'Card',
  momo: 'Mobile Money'
};

const currentSubtotal = () => getCart().reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);
const originalDiscount = () => getCart().reduce((sum, item) => sum + Math.max(0, (Number(item.originalPrice || item.price) - Number(item.price)) * Number(item.quantity || 0)), 0);

function getShippingFee() {
  if (deliveryQuote && Array.isArray(deliveryQuote.availableMethods)) {
    const chosen = deliveryQuote.availableMethods.find((m) => m.id === selectedDelivery);
    if (chosen) return Number(chosen.fee) || 0;
  }
  return 0;
}

function getSelectedDeliveryObj() {
  if (!deliveryQuote || !Array.isArray(deliveryQuote.availableMethods)) return null;
  return deliveryQuote.availableMethods.find((m) => m.id === selectedDelivery) || deliveryQuote.availableMethods[0] || null;
}

function totals() {
  const subtotal = currentSubtotal();
  const promo = promoState.valid ? Number(promoState.discount) || 0 : 0;
  const discounted = Math.max(0, subtotal - promo);
  const taxRate = Number(publicConfig.taxRate ?? 0.10);
  const tax = discounted * taxRate;
  const shipping = getShippingFee();
  return {
    subtotal: subtotal + originalDiscount(),
    discountedSubtotal: discounted,
    discount: originalDiscount(),
    promo,
    shipping,
    tax,
    total: discounted + tax + shipping
  };
}

function updateSummary() {
  const t = totals();
  $('#checkout-summary-items').innerHTML = getCart().map(
    (item) => `<div class="checkout-summary-item"><span>${esc(item.name)}${item.variant ? ` (${esc(item.variant)})` : ''} <small>× ${Number(item.quantity)}</small></span><strong>${formatPrice(Number(item.price) * Number(item.quantity))}</strong></div>`
  ).join('');

  $('#checkout-subtotal').textContent = formatPrice(t.subtotal);
  $('#checkout-discount-row').hidden = t.discount <= 0;
  $('#checkout-discount').textContent = `−${formatPrice(t.discount)}`;
  $('#checkout-promo-row').hidden = t.promo <= 0;
  $('#checkout-promo').textContent = `−${formatPrice(t.promo)}`;

  const hasRegion = Boolean($('#region')?.value);
  $('#checkout-shipping').textContent = !hasRegion
    ? 'Select region'
    : (t.shipping ? formatPrice(t.shipping) : 'Free');
  $('#checkout-tax').textContent = formatPrice(t.tax);
  $('#checkout-total').textContent = formatPrice(t.total);

  const promoFeedbackEl = $('#checkout-promo-feedback');
  if (promoFeedbackEl) {
    if (promoState.valid) {
      const labelText = promoState.type === 'free_shipping'
        ? 'Free standard shipping applied'
        : 'Promo discount applied';
      promoFeedbackEl.innerHTML = `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(34,197,94,.1);color:#168344;font-weight:600;">${labelText}</span> <button type="button" id="checkout-remove-promo" style="background:none;border:0;color:var(--color-text-muted);text-decoration:underline;cursor:pointer;font-size:12px;margin-left:6px;">Remove</button>`;
      $('#checkout-remove-promo')?.addEventListener('click', () => {
        promoCode = '';
        promoState = { valid: false, discount: 0, freeShipping: false, type: null, message: '' };
        removeStorageItem('zigvin_promo_code');
        refreshDeliveryQuote();
        updateSummary();
      });
    } else if (promoState.message) {
      promoFeedbackEl.innerHTML = `<span class="form-error">${esc(promoState.message)}</span>`;
    } else {
      promoFeedbackEl.textContent = '';
    }
  }

  $('#review-totals').innerHTML = `
    <div><span>Subtotal</span><strong>${formatPrice(t.subtotal)}</strong></div>
    ${t.discount ? `<div><span>Discount</span><strong>−${formatPrice(t.discount)}</strong></div>` : ''}
    ${t.promo ? `<div><span>Promo discount</span><strong>−${formatPrice(t.promo)}</strong></div>` : ''}
    <div><span>Shipping</span><strong>${t.shipping ? formatPrice(t.shipping) : 'Free'}</strong></div>
    <div><span>Estimated tax</span><strong>${formatPrice(t.tax)}</strong></div>
    <div class="review-total"><span>Total</span><strong>${formatPrice(t.total)}</strong></div>`;

  const activeCurrency = getUserCurrency ? getUserCurrency() : 'GHS';
  const noticeEl = $('#currency-payment-notice');
  if (noticeEl) {
    if (activeCurrency !== 'GHS') {
      noticeEl.hidden = false;
      noticeEl.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm0 9h1v5h-1zm0-3h1v2h-1z"/></svg> Orders are charged in <strong>Ghana Cedis (GH₵)</strong>. The price shown is an estimate. <strong>Actual charge: GH₵ ${t.total.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>`;
    } else {
      noticeEl.hidden = true;
    }
  }
}

function showStep(step) {
  activeStep = step;
  document.querySelectorAll('[data-step-panel]').forEach((panel) => {
    panel.hidden = Number(panel.dataset.stepPanel) !== step;
  });
  document.querySelectorAll('[data-step-indicator]').forEach((item) => {
    const n = Number(item.dataset.stepIndicator);
    item.classList.toggle('is-active', n === step);
    item.classList.toggle('is-done', n < step);
    item.querySelector('.step-number').innerHTML = n < step
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>'
      : String(n);
  });
  document.querySelectorAll('.step-line').forEach((line, index) => {
    line.classList.toggle('is-done', index + 1 < step);
  });
  $('#checkout-error').hidden = true;
  if (step === 2) renderDeliveryOptions();
  if (step === 3) renderPaymentStep();
  if (step === 4) renderReview();
  window.scrollTo({
    top: document.querySelector('.checkout-steps').getBoundingClientRect().top + window.scrollY - 120,
    behavior: 'smooth'
  });
}

function markError(input, message) {
  if (!input) return;
  input.setAttribute('aria-invalid', 'true');
  let error = input.parentElement.querySelector('.form-error');
  if (!error) {
    error = document.createElement('p');
    error.className = 'form-error';
    input.parentElement.append(error);
  }
  error.textContent = message;
}

function clearError(input) {
  if (!input) return;
  input.removeAttribute('aria-invalid');
  input.parentElement.querySelector('.form-error')?.remove();
}

function renderCityControl(regionName, preferredCity = '') {
  const container = $('#city-field-group');
  if (!container) return;

  const country = $('#country')?.value || 'Ghana';
  const regionObj = country === 'Ghana' ? regionsList.find((r) => r.region === regionName) : null;
  const cities = regionObj?.cities?.length
    ? regionObj.cities
    : (country === 'Ghana' ? (GHANA_DEFAULT_CITIES[regionName] || []) : []);

  if (cities.length > 0) {
    const optionsHtml = [
      '<option value="">Select city / area</option>',
      ...cities.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`),
      `<option value="Other">Other area in ${esc(regionName)}</option>`
    ].join('');

    container.innerHTML = `<label class="form-label" for="city">City / Area</label><select class="form-input form-select" id="city" name="city" autocomplete="address-level2" required>${optionsHtml}</select>`;
    const select = $('#city');
    if (preferredCity) {
      const exact = cities.find((c) => c.toLowerCase() === preferredCity.toLowerCase());
      select.value = exact || 'Other';
    }
  } else {
    container.innerHTML = `<label class="form-label" for="city">City / Town</label><input class="form-input" id="city" name="city" autocomplete="address-level2" placeholder="Enter your city or town" required>`;
    if (preferredCity) {
      $('#city').value = preferredCity;
    }
  }

  $('#city')?.addEventListener('change', () => {
    clearError($('#city'));
    refreshDeliveryQuote();
  });
}

function getRegionsForCountry(countryName) {
  if (countryName === 'Ghana' && regionsList.length) {
    return regionsList.map((r) => r.region);
  }
  return COUNTRY_REGIONS[countryName] || null;
}

function populateRegionsForCountry(countryName, preferredRegion = '', preferredCity = '') {
  const group = $('#region-field-group') || $('#region')?.parentElement;
  if (!group) return;

  const list = getRegionsForCountry(countryName);
  const labelText = countryName === 'United States'
    ? 'State'
    : (countryName === 'Canada' ? 'Province / Territory' : 'Region / State');

  if (Array.isArray(list) && list.length > 0) {
    group.innerHTML = `<label class="form-label" for="region">${labelText}</label><select class="form-input form-select" id="region" name="region" autocomplete="address-level1" required><option value="">Select ${labelText.toLowerCase()}</option>${list.map((reg) => `<option value="${esc(reg)}">${esc(reg)}</option>`).join('')}</select>`;
    const regionSelect = $('#region');
    const match = preferredRegion
      ? list.find((r) => r.toLowerCase() === preferredRegion.toLowerCase())
      : null;
    const chosenRegion = match || (countryName === 'Ghana' ? 'Greater Accra' : '');
    regionSelect.value = chosenRegion;
    renderCityControl(chosenRegion, preferredCity);

    regionSelect.addEventListener('change', () => {
      clearError(regionSelect);
      renderCityControl(regionSelect.value, '');
      refreshDeliveryQuote();
      if (activeStep === 3) renderPaymentStep();
    });
  } else {
    group.innerHTML = `<label class="form-label" for="region">${labelText}</label><input class="form-input" id="region" name="region" autocomplete="address-level1" placeholder="Enter your state, province, or region" required>`;
    const regionInput = $('#region');
    if (preferredRegion) {
      regionInput.value = preferredRegion;
    }
    renderCityControl(preferredRegion || '', preferredCity);

    regionInput.addEventListener('change', () => {
      clearError(regionInput);
      refreshDeliveryQuote();
    });
  }
}

function renderDeliveryOptions() {
  const container = $('#delivery-options');
  if (!container) return;

  const methods = deliveryQuote?.availableMethods || [];
  if (!methods.length) {
    container.innerHTML = '<p class="text-muted">Select your shipping region first to view available delivery methods.</p>';
    return;
  }

  if (!methods.some((m) => m.id === selectedDelivery)) {
    selectedDelivery = methods[0].id;
  }

  const icons = {
    standard: '<svg viewBox="0 0 32 32"><path d="M3 8h17v16H3zM20 13h5l5 6v5H20zM8 25a3 3 0 1 0 6 0m10 0a3 3 0 1 0 6 0"/></svg>',
    express: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 11-13h-7l1-7Z"/></svg>',
    'next-day': '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>'
  };

  container.innerHTML = methods.map((m) => {
    const isSelected = m.id === selectedDelivery;
    const priceLabel = m.fee === 0 ? 'FREE' : formatPrice(m.fee);
    const badge = m.id === 'standard'
      ? '<span class="badge badge-success">Standard</span>'
      : (m.id === 'next-day' ? '<span class="badge badge-primary">Fastest</span>' : '');
    return `<label class="delivery-option ${isSelected ? 'is-selected' : ''}">
      <input type="radio" name="delivery" value="${esc(m.id)}" ${isSelected ? 'checked' : ''}>
      <span class="delivery-icon" aria-hidden="true">${icons[m.id] || ''}</span>
      <span class="delivery-copy"><strong>${esc(m.label)}</strong><small>${esc(m.estimatedDays)}</small></span>
      <span class="delivery-price">${esc(priceLabel)}</span>
      ${badge}
    </label>`;
  }).join('');

  container.querySelectorAll('input[name="delivery"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      selectedDelivery = radio.value;
      container.querySelectorAll('.delivery-option').forEach((label) => {
        label.classList.toggle('is-selected', label.querySelector('input').checked);
      });
      updateSummary();
    });
  });
}

async function refreshDeliveryQuote() {
  const country = $('#country')?.value?.trim() || 'Ghana';
  const region = $('#region')?.value?.trim() || '';
  const rawCity = $('#city')?.value?.trim() || '';
  const city = rawCity === 'Other' ? '' : rawCity;

  if (!region) {
    deliveryQuote = null;
    updateSummary();
    if (activeStep === 2) renderDeliveryOptions();
    return;
  }

  const t = totals();
  try {
    const query = new URLSearchParams({
      country,
      region,
      city,
      method: selectedDelivery,
      subtotal: String(t.discountedSubtotal),
      promoCode: promoState.valid ? promoCode : ''
    });
    const res = await apiGet(`/api/delivery/quote?${query.toString()}`);
    if (res?.success) {
      deliveryQuote = res;
      if (Array.isArray(res.availableMethods) && !res.availableMethods.some((m) => m.id === selectedDelivery)) {
        selectedDelivery = res.availableMethods[0]?.id || 'standard';
      }
      if (activeStep === 2) renderDeliveryOptions();
      updateSummary();
    }
  } catch {
    // Keep existing quote if request fails transiently
  }
}

function renderPaymentStep() {
  const tabsEl = $('#payment-tabs');
  const panelsEl = $('#payment-panels');
  if (!tabsEl || !panelsEl) return;

  const methods = publicConfig.enabledPaymentMethods?.length
    ? publicConfig.enabledPaymentMethods
    : ['bank_transfer', 'pay_on_delivery'];

  const currentCountry = ($('#country')?.value || address.country || 'Ghana').trim().toLowerCase();
  const currentRegion = ($('#region')?.value || address.region || '').trim().toLowerCase();
  const isGreaterAccra = currentCountry === 'ghana' && currentRegion === 'greater accra';

  if (!methods.includes(paymentMethod)) {
    paymentMethod = methods[0];
  }

  tabsEl.innerHTML = methods.map((method) => {
    const label = PAYMENT_LABELS[method] || method;
    return `<button type="button" role="tab" aria-selected="${method === paymentMethod}" data-payment-tab="${esc(method)}">${esc(label)}</button>`;
  }).join('');

  panelsEl.innerHTML = methods.map((method) => {
    const hiddenAttr = method === paymentMethod ? '' : 'hidden';
    if (method === 'bank_transfer') {
      const bank = publicConfig.bankDetails || {};
      const holdHours = Number(publicConfig.holdHours || 24);
      const accountNumberHtml = bank.accountNumber
        ? `<p><strong>Account Number:</strong> ${esc(bank.accountNumber)}</p>`
        : '<p><strong>Account Number:</strong> Provided after checkout or via support@zigvin.com</p>';
      return `<section class="payment-panel" data-payment-panel="bank_transfer" ${hiddenAttr}>
        <div class="bank-details">
          <h3>Bank transfer details</h3>
          <p><strong>Bank:</strong> ${esc(bank.bankName || 'GT Bank Ghana')}</p>
          <p><strong>Account Name:</strong> ${esc(bank.accountName || 'ZIGVIN Electronics Ltd')}</p>
          ${accountNumberHtml}
          <p>Use your order number as the payment reference. Your order is held for ${holdHours} hours while we confirm your transfer.</p>
        </div>
      </section>`;
    }

    if (method === 'pay_on_delivery') {
      const eligibilityNote = isGreaterAccra
        ? '<p>Pay with cash or Mobile Money when your delivery arrives in Greater Accra.</p>'
        : '<p class="form-error" style="margin-top:8px;">Pay on delivery is only available in Greater Accra.</p>';
      return `<section class="payment-panel" data-payment-panel="pay_on_delivery" ${hiddenAttr}>
        <div class="bank-details">
          <h3>Pay on delivery</h3>
          ${eligibilityNote}
          <p>Please keep your phone reachable on the delivery day so our courier can coordinate drop-off.</p>
        </div>
      </section>`;
    }

    if (method === 'paystack' || method === 'card' || method === 'momo') {
      return `<section class="payment-panel" data-payment-panel="${esc(method)}" ${hiddenAttr}>
        <div class="bank-details">
          <h3>Pay securely with Paystack</h3>
          <p>Pay with Visa, Mastercard, or Mobile Money (MTN MoMo, Telecel Cash, AT Money). You will be redirected to Paystack to complete payment.</p>
        </div>
      </section>`;
    }

    return `<section class="payment-panel" data-payment-panel="${esc(method)}" ${hiddenAttr}>
      <div class="bank-details">
        <h3>${esc(PAYMENT_LABELS[method] || method)}</h3>
        <p>You will complete payment with ${esc(PAYMENT_LABELS[method] || method)} after reviewing your order.</p>
      </div>
    </section>`;
  }).join('');

  tabsEl.querySelectorAll('[data-payment-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      paymentMethod = tab.dataset.paymentTab;
      tabsEl.querySelectorAll('[data-payment-tab]').forEach((btn) => {
        btn.setAttribute('aria-selected', String(btn.dataset.paymentTab === paymentMethod));
      });
      panelsEl.querySelectorAll('[data-payment-panel]').forEach((panel) => {
        panel.hidden = panel.dataset.paymentPanel !== paymentMethod;
      });
    });
  });
}

async function validateAddress() {
  const fields = ['first-name', 'last-name', 'email', 'phone', 'street', 'region', 'city', 'postal', 'country'].map((id) => $('#' + id));
  let firstError = null;

  fields.forEach((input) => {
    if (!input) return;
    clearError(input);
    let message = '';
    if (!input.value.trim()) message = 'This field is required.';
    else if (input.id === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) message = 'Enter a valid email address.';
    else if (input.id === 'phone' && input.value.replace(/\D/g, '').length < 10) message = 'Enter a phone number with at least 10 digits.';
    if (message) {
      markError(input, message);
      firstError ||= input;
    }
  });

  if (firstError) {
    firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    firstError.focus();
    return false;
  }

  const rawCity = $('#city').value.trim();
  const resolvedCity = rawCity === 'Other' ? 'Other area' : rawCity;

  const saved = {
    firstName: $('#first-name').value.trim(),
    lastName: $('#last-name').value.trim(),
    email: $('#email').value.trim(),
    phone: $('#phone').value.trim(),
    street: $('#street').value.trim(),
    apartment: $('#apartment').value.trim(),
    city: resolvedCity,
    region: $('#region').value.trim(),
    postal: $('#postal').value.trim(),
    country: $('#country').value
  };

  if ($('#save-address').checked) {
    setStorageItem('zigvin_saved_address', JSON.stringify(saved));
    try {
      const addresses = JSON.parse(getStorageItem('zigvin_addresses') || '[]');
      const hasDefault = addresses.some((a) => a.isDefault);
      const newEntry = {
        id: `addr-checkout-${Date.now()}`,
        fullName: `${saved.firstName} ${saved.lastName}`.trim(),
        phone: saved.phone,
        street: saved.street,
        apartment: saved.apartment,
        city: saved.city,
        region: saved.region,
        postal: saved.postal,
        country: saved.country,
        isDefault: !hasDefault
      };
      const existingIdx = addresses.findIndex((a) => a.street === saved.street && a.city === saved.city);
      if (existingIdx >= 0) addresses[existingIdx] = { ...addresses[existingIdx], ...newEntry, id: addresses[existingIdx].id };
      else addresses.push(newEntry);
      setStorageItem('zigvin_addresses', JSON.stringify(addresses));
    } catch {}
  } else {
    removeStorageItem('zigvin_saved_address');
  }

  address = saved;

  if (promoCode) {
    await validatePromoWithServer(saved.email);
  }
  await refreshDeliveryQuote();
  return true;
}

function validatePayment() {
  const countryNorm = (address.country || $('#country')?.value || 'Ghana').trim().toLowerCase();
  const regionNorm = (address.region || $('#region')?.value || '').trim().toLowerCase();
  if (paymentMethod === 'pay_on_delivery' && (countryNorm !== 'ghana' || regionNorm !== 'greater accra')) {
    showToast('Pay on delivery is only available in Greater Accra.', 'error');
    const errorBox = $('#checkout-error');
    if (errorBox) {
      errorBox.textContent = 'Pay on delivery is only available in Greater Accra.';
      errorBox.hidden = false;
    }
    return false;
  }
  return true;
}

function paymentDescription() {
  if (paymentMethod === 'bank_transfer') {
    return `Bank Transfer · Held for ${Number(publicConfig.holdHours || 24)} hours`;
  }
  if (paymentMethod === 'pay_on_delivery') {
    return 'Pay on Delivery (Greater Accra)';
  }
  return PAYMENT_LABELS[paymentMethod] || paymentMethod;
}

function renderReview() {
  const a = address;
  $('#review-address').innerHTML = `<h3>Shipping to</h3><p>${esc(a.firstName)} ${esc(a.lastName)}<br>${esc(a.street)}${a.apartment ? `, ${esc(a.apartment)}` : ''}<br>${esc(a.city)}, ${esc(a.region)} ${esc(a.postal)}<br>${esc(a.country)}<br>${esc(a.email)} · ${esc(a.phone)}</p>`;

  const deliveryObj = getSelectedDeliveryObj();
  const deliveryFee = deliveryObj ? deliveryObj.fee : getShippingFee();
  const deliveryLabel = deliveryObj ? `${deliveryObj.label} · ${deliveryObj.estimatedDays}` : selectedDelivery;
  $('#review-delivery').innerHTML = `<h3>Delivery</h3><p>${esc(deliveryLabel)} · ${deliveryFee ? formatPrice(deliveryFee) : 'Free'}</p>`;

  $('#review-payment').innerHTML = `<h3>Payment</h3><p>${esc(paymentDescription())}</p>`;
  $('#review-items').innerHTML = getCart().map(
    (item) => `<div class="review-order-item"><img src="${esc(item.thumbnail || item.image || '')}" alt="" loading="lazy"><span>${esc(item.name)}${item.variant ? ` (${esc(item.variant)})` : ''} <small>× ${Number(item.quantity)}</small></span><strong>${formatPrice(Number(item.price) * Number(item.quantity))}</strong></div>`
  ).join('');

  updateSummary();
  $('#confirm-order').textContent = `Confirm & Place Order · ${formatPrice(totals().total)}`;
}

async function validatePromoWithServer(email = '', { silent = true } = {}) {
  if (!promoCode) {
    promoState = { valid: false, discount: 0, freeShipping: false, type: null, message: '' };
    updateSummary();
    return false;
  }
  try {
    const res = await apiPost('/api/promo/validate', {
      code: promoCode,
      subtotal: currentSubtotal(),
      email
    });
    if (res?.valid) {
      promoState = {
        valid: true,
        discount: Number(res.discount) || 0,
        freeShipping: Boolean(res.freeShipping),
        type: res.type || null,
        message: 'Promo discount applied.'
      };
      setStorageItem('zigvin_promo_code', promoCode);
      if (!silent) showToast('Promo discount applied.', 'success');
      updateSummary();
      return true;
    } else {
      promoState = { valid: false, discount: 0, freeShipping: false, type: null, message: res?.message || 'This code is not valid.' };
      if (!silent && promoState.message) showToast(promoState.message, 'error');
      promoCode = '';
      removeStorageItem('zigvin_promo_code');
      updateSummary();
      return false;
    }
  } catch (err) {
    if (!silent) {
      const msg = err.message || 'Could not validate promo code right now.';
      promoState = { valid: false, discount: 0, freeShipping: false, type: null, message: msg };
      showToast(msg, 'error');
      updateSummary();
    }
    return false;
  }
}

async function placeOrder() {
  const btn = $('#confirm-order') || $('#confirm-order-btn');
  const errorBox = $('#checkout-error');
  if (errorBox) {
    errorBox.textContent = '';
    errorBox.hidden = true;
  }
  btn.textContent = 'Checking stock...';
  btn.disabled = true;

  const cart = getCart().map((item) => ({ ...item }));
  const cityToSend = address.city === 'Other area' ? '' : address.city;

  const redirectWithStockProblems = (message) => {
    const fullMsg = message || 'Some items in your cart are no longer available in the requested quantity.';
    if (errorBox) {
      errorBox.textContent = fullMsg;
      errorBox.hidden = false;
    }
    showToast(fullMsg, 'error');
    try {
      sessionStorage.setItem('zigvin_cart_notice', fullMsg);
    } catch {}
    window.setTimeout(() => {
      window.location.href = 'cart.html';
    }, 1500);
  };

  // Validate stock & prices before submitting the order
  try {
    const valRes = await apiPost('/api/cart/validate', {
      items: cart.map((item) => ({
        productId: item.id,
        variant: item.variant || '',
        quantity: Number(item.quantity) || 1
      }))
    });
    if (valRes && !valRes.allValid) {
      const issues = (valRes.lines || [])
        .filter((l) => !l.valid && l.message)
        .map((l) => `${l.name || l.productId}: ${l.message}`);
      redirectWithStockProblems(issues.join(' ') || 'Stock changed for items in your cart.');
      return;
    }
  } catch (valErr) {
    if (valErr.isNetworkError || !valErr.status) {
      const offlineMsg = 'We cannot place your order right now. Please try again in a few minutes.';
      if (errorBox) {
        errorBox.textContent = offlineMsg;
        errorBox.hidden = false;
      }
      showToast(offlineMsg, 'error');
      btn.textContent = `Confirm & Place Order · ${formatPrice(totals().total)}`;
      btn.disabled = false;
      return;
    }
    if (valErr.status === 409) {
      redirectWithStockProblems(valErr.message);
      return;
    }
  }

  btn.textContent = 'Placing order...';

  try {
    const urlParams = new URLSearchParams(window.location.search);
    const replaceOrder = urlParams.get('replaceOrder') || sessionStorage.getItem('zigvin_pending_paystack_order') || null;
    const result = await apiPost('/api/orders', {
      customerName: `${address.firstName} ${address.lastName}`.trim(),
      customerEmail: address.email,
      items: cart.map((item) => ({
        productId: item.id,
        name: item.name,
        variant: item.variant || '',
        quantity: Number(item.quantity) || 1,
        image: item.thumbnail || item.image || ''
      })),
      shippingAddress: {
        street: address.street,
        city: address.city || cityToSend || 'Accra',
        region: address.region,
        country: address.country,
        phone: address.phone
      },
      deliveryMethod: selectedDelivery,
      paymentMethod,
      promoCode: promoCode || null,
      replaceOrderNumber: replaceOrder
    });

    if (!result.success) {
      throw new Error(result.message || 'Could not place order.');
    }

    let orders = [];
    try {
      orders = JSON.parse(localStorage.getItem('zigvin_orders') || '[]');
      if (!Array.isArray(orders)) orders = [];
    } catch {
      orders = [];
    }

    orders.push({
      orderId: result.orderId,
      trackingNumber: result.trackingNumber,
      estimatedDelivery: result.estimatedDelivery,
      items: cart,
      shipping: { ...address },
      delivery: {
        method: selectedDelivery,
        cost: Number(result.shippingCost) || 0
      },
      payment: {
        method: result.paymentMethod || paymentMethod,
        status: result.paymentStatus || 'pending',
        reference: result.paymentReference || '',
        holdExpiresAt: result.holdExpiresAt || null,
        description: paymentDescription()
      },
      subtotal: Number(result.subtotal) || currentSubtotal(),
      shippingCost: Number(result.shippingCost) || 0,
      tax: Number(result.tax) || 0,
      discount: Number(result.discount) || 0,
      total: Number(result.total) || totals().total,
      status: 'Order Placed',
      unsynced: false,
      date: new Date().toISOString()
    });
    localStorage.setItem('zigvin_orders', JSON.stringify(orders));

    if (result.authorizationUrl) {
      try { sessionStorage.setItem('zigvin_pending_paystack_order', result.orderId); } catch {}
      window.location.href = result.authorizationUrl;
      return;
    }

    try { sessionStorage.removeItem('zigvin_pending_paystack_order'); } catch {}
    ZigvinStore.clearCart();
    removeStorageItem('zigvin_promo_code');

    window.location.href =
      'order-success.html' +
      `?order=${encodeURIComponent(result.orderId)}` +
      `&tracking=${encodeURIComponent(result.trackingNumber)}` +
      `&delivery=${encodeURIComponent(result.estimatedDelivery || '')}` +
      `&payment=${encodeURIComponent(result.paymentMethod || paymentMethod)}`;
  } catch (err) {
    if (err.isNetworkError || !err.status) {
      const offlineMsg = 'We cannot place your order right now. Please try again in a few minutes.';
      if (errorBox) {
        errorBox.textContent = offlineMsg;
        errorBox.hidden = false;
      }
      showToast(offlineMsg, 'error');
      btn.textContent = `Confirm & Place Order · ${formatPrice(totals().total)}`;
      btn.disabled = false;
      return;
    }

    if (err.status === 409) {
      const issues = Array.isArray(err.data?.stockIssues)
        ? err.data.stockIssues.map((i) => i.message).filter(Boolean).join(' ')
        : '';
      redirectWithStockProblems(issues || err.message);
      return;
    }

    if (errorBox) {
      errorBox.textContent = err.message || 'Please check your order details and try again.';
      errorBox.hidden = false;
    }
    showToast(err.message || 'Could not place order.', 'error');
    btn.textContent = `Confirm & Place Order · ${formatPrice(totals().total)}`;
    btn.disabled = false;
  }
}

async function init() {
  if (!getCart().length) {
    $('#checkout-layout').hidden = true;
    $('#checkout-empty').hidden = false;
    return;
  }

  const phoneInput = $('#phone');
  if (phoneInput && !phoneInput.parentElement.querySelector('.checkout-sms-hint')) {
    const hint = document.createElement('p');
    hint.className = 'form-hint checkout-sms-hint';
    hint.textContent = 'Ghana orders receive free SMS delivery updates.';
    phoneInput.insertAdjacentElement('afterend', hint);
  }

  let savedData = null;
  try {
    const accountAddresses = JSON.parse(getStorageItem('zigvin_addresses') || '[]');
    const defaultAddr = accountAddresses.find((a) => a.isDefault) || accountAddresses[0];
    if (defaultAddr) {
      savedData = {
        firstName: defaultAddr.fullName?.split(' ')[0] || '',
        lastName: defaultAddr.fullName?.split(' ').slice(1).join(' ') || '',
        email: '',
        phone: defaultAddr.phone || '',
        street: defaultAddr.street || '',
        apartment: defaultAddr.apartment || '',
        city: defaultAddr.city || '',
        region: defaultAddr.region || '',
        postal: defaultAddr.postal || '',
        country: defaultAddr.country || 'Ghana'
      };
    }
  } catch {}
  if (!savedData) {
    const raw = getStorageItem('zigvin_saved_address');
    if (raw) {
      try {
        savedData = JSON.parse(raw);
      } catch {
        removeStorageItem('zigvin_saved_address');
      }
    }
  }

  const user = ZigvinStore.getUser();
  if (user && savedData && !savedData.email) {
    savedData.email = user.email || '';
  }

  if (savedData) {
    for (const [key, id] of Object.entries({
      firstName: 'first-name',
      lastName: 'last-name',
      email: 'email',
      phone: 'phone',
      street: 'street',
      apartment: 'apartment',
      postal: 'postal',
      country: 'country'
    })) {
      if (savedData[key] && $('#' + id)) $('#' + id).value = savedData[key];
    }
    $('#saved-address-indicator').hidden = false;
  } else if (user) {
    if ($('#first-name') && user.firstName) $('#first-name').value = user.firstName;
    if ($('#last-name') && user.lastName) $('#last-name').value = user.lastName;
    if ($('#email') && user.email) $('#email').value = user.email;
    if ($('#phone') && user.phone) $('#phone').value = user.phone;
  }

  const countrySelect = $('#country');
  if (countrySelect) {
    countrySelect.innerHTML = ALL_COUNTRIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    if (savedData?.country && ALL_COUNTRIES.some((c) => c.toLowerCase() === savedData.country.toLowerCase())) {
      countrySelect.value = ALL_COUNTRIES.find((c) => c.toLowerCase() === savedData.country.toLowerCase());
    } else {
      countrySelect.value = 'Ghana';
    }
  }

  const initialCountry = countrySelect?.value || 'Ghana';
  populateRegionsForCountry(initialCountry, savedData?.region || '', savedData?.city || '');

  countrySelect?.addEventListener('change', () => {
    clearError(countrySelect);
    populateRegionsForCountry(countrySelect.value, '', '');
    refreshDeliveryQuote();
    if (activeStep === 3) renderPaymentStep();
  });

  // Load config, regions, and validate cart prices in parallel
  try {
    const [cfgRes, regionsRes, cartRes] = await Promise.all([
      apiGet('/api/config/public').catch(() => null),
      apiGet('/api/delivery/regions').catch(() => null),
      apiPost('/api/cart/validate', {
        items: getCart().map((item) => ({
          productId: item.id,
          variant: item.variant || '',
          quantity: Number(item.quantity) || 1
        }))
      }).catch(() => null)
    ]);

    if (cfgRes?.success) {
      publicConfig = cfgRes;
      if (cfgRes.enabledPaymentMethods?.length) {
        paymentMethod = cfgRes.enabledPaymentMethods[0];
      }
    }

    if (regionsRes?.regions && Array.isArray(regionsRes.regions)) {
      regionsList = regionsRes.regions;
      if ((countrySelect?.value || 'Ghana') === 'Ghana') {
        populateRegionsForCountry('Ghana', $('#region')?.value || savedData?.region || 'Greater Accra', $('#city')?.value || savedData?.city || '');
      }
    }

    if (cartRes?.lines && Array.isArray(cartRes.lines)) {
      let changed = false;
      const updated = getCart().map((item, idx) => {
        const line = cartRes.lines[idx];
        if (!line) return item;
        if (line.serverPrice > 0 && Number(item.price) !== Number(line.serverPrice)) {
          changed = true;
          return { ...item, price: line.serverPrice };
        }
        return item;
      });
      if (changed) ZigvinStore.saveCart(updated);
      const invalidLine = cartRes.lines.find((l) => !l.valid && l.message);
      if (invalidLine) {
        showToast(invalidLine.message, 'error');
      }
    }
  } catch {}

  if (promoCode) {
    await validatePromoWithServer($('#email')?.value?.trim() || '');
  }

  await refreshDeliveryQuote();
  renderPaymentStep();
  updateSummary();

  document.querySelectorAll('[data-next-step]').forEach((button) => {
    button.addEventListener('click', async () => {
      const nextStep = Number(button.dataset.nextStep);
      if (nextStep === 2) {
        const ok = await validateAddress();
        if (!ok) return;
      }
      showStep(nextStep);
    });
  });

  document.querySelectorAll('[data-back-step]').forEach((button) => {
    button.addEventListener('click', () => showStep(Number(button.dataset.backStep)));
  });

  $('#review-order')?.addEventListener('click', () => {
    if (validatePayment()) showStep(4);
  });

  $('#confirm-order')?.addEventListener('click', placeOrder);

  $('#checkout-promo-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = $('#checkout-promo-code');
    const code = input?.value?.trim().toUpperCase() || '';
    if (!code) return;
    promoCode = code;
    const ok = await validatePromoWithServer($('#email')?.value?.trim() || '', { silent: false });
    if (ok && input) input.value = '';
    await refreshDeliveryQuote();
    if (activeStep === 4) renderReview();
  });

  window.addEventListener('currency:changed', () => {
    updateSummary();
    if (activeStep === 2) renderDeliveryOptions();
    if (activeStep === 4) renderReview();
  });

  const requestedStep = Number(new URLSearchParams(window.location.search).get('step'));
  if (requestedStep === 3 && (await validateAddress().catch(() => false))) {
    showStep(3);
  }
}

runPageInit('checkout', init);
