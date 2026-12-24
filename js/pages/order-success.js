import { runPageInit } from '../core/page-safety.js';
import { getStorageItem } from '../core/store.js';
import { apiGet } from '../core/api.js';
import { getFeaturedProducts } from '../data/products.js';
import { renderProductCard, initProductActions, initProductImageFallbacks } from '../components/product-card.js';

async function init() {
  const urlParams = new URLSearchParams(window.location.search);
  let orders = [];
  try {
    orders = JSON.parse(getStorageItem('zigvin_orders', '[]'));
    if (!Array.isArray(orders)) orders = [];
  } catch {
    orders = [];
  }

  const orderId = urlParams.get('order') || (orders[0]?.orderId ?? '');
  const order = orders.find((item) => item.orderId === orderId) || orders[orders.length - 1] || null;
  const trackingNumber = urlParams.get('tracking') || order?.trackingNumber || '';
  const estimatedDelivery = urlParams.get('delivery') || order?.estimatedDelivery || '';
  const paymentMethod = urlParams.get('payment') || order?.payment?.method || '';

  const orderIdElement = document.querySelector('#success-order-id');
  const trackingElement = document.querySelector('#success-tracking-number');
  const estimatedElement = document.querySelector('#success-estimated-delivery');
  const trackLink = document.querySelector('#track-order-link');

  if (orderIdElement) orderIdElement.textContent = orderId || '—';
  if (trackingElement) trackingElement.textContent = trackingNumber || '—';
  if (estimatedElement) {
    estimatedElement.textContent = estimatedDelivery
      ? `Estimated delivery: ${estimatedDelivery}`
      : 'Estimated delivery: Standard delivery';
    estimatedElement.style.fontWeight = '600';
    estimatedElement.style.color = 'var(--color-text-primary, #111)';
  }

  const saved = (() => {
    try {
      return JSON.parse(getStorageItem('zigvin_saved_address', 'null'));
    } catch {
      return null;
    }
  })();
  const firstName = order?.shipping?.firstName || saved?.firstName;
  const thanksEl = document.querySelector('#success-thanks');
  if (thanksEl) thanksEl.textContent = firstName ? `Thank you, ${firstName}.` : 'Thank you for your order.';

  const copyEl = document.querySelector('#success-copy');
  const paystackRef = urlParams.get('reference') || urlParams.get('trxref') || '';
  if (copyEl) {
    if (paystackRef) {
      copyEl.textContent = 'Verifying your Paystack payment...';
      try {
        const verifyRes = await apiGet(`/api/payments/paystack/verify?reference=${encodeURIComponent(paystackRef)}`);
        if (verifyRes?.success) {
          copyEl.textContent = 'Payment confirmed. Your order is being prepared and we have sent your confirmation.';
        } else {
          copyEl.textContent = verifyRes?.message || 'Payment verification is pending. Check your order status below.';
        }
      } catch (err) {
        copyEl.textContent = err?.message || 'We are confirming your payment. Check your order status below.';
      }
    } else if (paymentMethod === 'bank_transfer') {
      let bankLine = '';
      try {
        const cfg = await apiGet('/api/config/public');
        const bank = cfg?.bankDetails;
        if (bank?.bankName) {
          bankLine = ` Transfer to ${bank.bankName} (${bank.accountName}${bank.accountNumber ? `, ${bank.accountNumber}` : ''}).`;
        }
      } catch {}
      const holdHours = order?.payment?.holdExpiresAt ? '24 hours' : '24 hours';
      copyEl.textContent = `Use ${orderId} as your payment reference. Your order is held for ${holdHours} while we confirm your transfer.${bankLine}`;
    } else if (paymentMethod === 'pay_on_delivery') {
      copyEl.textContent = 'Your order has been received. Payment will be collected when your items arrive.';
    } else {
      copyEl.textContent = 'Your order has been received. We will send an update when its status changes.';
    }
  }

  if (trackLink) {
    trackLink.href = trackingNumber
      ? `track-order.html?tracking=${encodeURIComponent(trackingNumber)}`
      : 'track-order.html';
  }

  const copyButton = document.querySelector('#copy-tracking');
  if (copyButton) {
    copyButton.disabled = !trackingNumber;
    copyButton.addEventListener('click', async () => {
      if (!trackingNumber) return;
      try {
        await navigator.clipboard.writeText(trackingNumber);
      } catch {
        const temporary = document.createElement('textarea');
        temporary.value = trackingNumber;
        temporary.style.position = 'fixed';
        temporary.style.opacity = '0';
        document.body.append(temporary);
        temporary.select();
        document.execCommand('copy');
        temporary.remove();
      }
      const textSpan = copyButton.querySelector('.copy-text') || copyButton;
      const originalText = textSpan.textContent;
      textSpan.textContent = 'Copied';
      window.setTimeout(() => {
        textSpan.textContent = originalText;
      }, 2000);
    });
  }

  const grid = document.querySelector('#success-recommendations');
  if (grid) {
    grid.innerHTML = getFeaturedProducts(4).map((product) => renderProductCard(product)).join('');
    initProductActions(grid);
    initProductImageFallbacks(grid);
  }
}

runPageInit('order-success', init);
