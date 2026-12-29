import { runPageInit } from '../core/page-safety.js';
import ZigvinStore, { getStorageItem, removeStorageItem } from '../core/store.js';
import { apiGet, apiPost } from '../core/api.js';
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
  const paystackRef = urlParams.get('reference') || urlParams.get('trxref') || '';

  const orderIdElement = document.querySelector('#success-order-id');
  const trackingElement = document.querySelector('#success-tracking-number');
  const estimatedElement = document.querySelector('#success-estimated-delivery');
  const trackLink = document.querySelector('#track-order-link');
  const checkEl = document.querySelector('#success-check');
  const eyebrowEl = document.querySelector('#success-eyebrow');
  const titleEl = document.querySelector('#success-title');
  const thanksEl = document.querySelector('#success-thanks');
  const copyEl = document.querySelector('#success-copy');
  const retryActionsEl = document.querySelector('#paystack-retry-actions');
  const retryBtn = document.querySelector('#retry-paystack-btn');
  const otherWayLink = document.querySelector('#pay-other-way-link');
  const successActionsEl = document.querySelector('#success-actions');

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
  if (thanksEl) thanksEl.textContent = firstName ? `Thank you, ${firstName}.` : 'Thank you for your order.';

  const isPaystackFlow = Boolean(paystackRef) || ['paystack', 'card', 'momo'].includes(String(paymentMethod).toLowerCase());

  if (isPaystackFlow) {
    if (checkEl) checkEl.hidden = true;
    if (eyebrowEl) eyebrowEl.textContent = 'ZIGVIN / PAYMENT VERIFICATION';
    if (titleEl) titleEl.textContent = 'Verifying Payment';
    if (copyEl) copyEl.textContent = 'Checking your payment status with Paystack...';
    if (successActionsEl) successActionsEl.hidden = true;

    if (!paystackRef) {
      if (eyebrowEl) eyebrowEl.textContent = 'ZIGVIN / PAYMENT PENDING';
      if (titleEl) titleEl.textContent = 'Payment Not Confirmed Yet';
      if (copyEl) copyEl.textContent = 'Payment not confirmed yet. You can try Paystack again or choose another payment method.';
      if (retryActionsEl) retryActionsEl.hidden = false;
      if (otherWayLink && orderId) otherWayLink.href = `checkout.html?step=3&replaceOrder=${encodeURIComponent(orderId)}`;
    } else {
      try {
        const verifyRes = await apiGet(`/api/payments/paystack/verify?reference=${encodeURIComponent(paystackRef)}`);
        ZigvinStore.clearCart();
        removeStorageItem('zigvin_promo_code');
        try { sessionStorage.removeItem('zigvin_pending_paystack_order'); } catch {}

        if (verifyRes?.latePayment) {
          if (checkEl) checkEl.hidden = true;
          if (eyebrowEl) eyebrowEl.textContent = 'ZIGVIN / ADMIN REVIEW';
          if (titleEl) titleEl.textContent = 'Payment Received — Review Needed';
          if (copyEl) {
            copyEl.textContent = verifyRes.message || 'Your payment arrived after this order was cancelled. Our team has been alerted to reinstate your order or issue a refund.';
          }
          if (successActionsEl) successActionsEl.hidden = false;
        } else {
          if (checkEl) checkEl.hidden = false;
          if (eyebrowEl) eyebrowEl.textContent = 'ZIGVIN / ORDER RECEIVED';
          if (titleEl) titleEl.textContent = 'Order Confirmed';
          if (copyEl) copyEl.textContent = 'Payment confirmed. Your order is being prepared and we have sent your confirmation.';
          if (successActionsEl) successActionsEl.hidden = false;
        }
      } catch (err) {
        const data = err?.data || {};
        const status = String(data.status || '').toLowerCase();
        const isCancelled = Boolean(data.cancelled) || status === 'failed';
        const reason = data.gatewayResponse || err?.message || 'Payment not confirmed yet.';

        if (checkEl) checkEl.hidden = true;
        if (retryActionsEl) retryActionsEl.hidden = false;
        if (successActionsEl) successActionsEl.hidden = false;

        if (isCancelled) {
          try { sessionStorage.removeItem('zigvin_pending_paystack_order'); } catch {}
          if (eyebrowEl) eyebrowEl.textContent = 'ZIGVIN / PAYMENT FAILED';
          if (titleEl) titleEl.textContent = 'Payment Failed';
          if (copyEl) {
            copyEl.textContent = `Your payment did not go through (${reason}). Your order was cancelled and your cart items are still saved so you can try again or pay another way.`;
          }
          if (otherWayLink) otherWayLink.href = 'checkout.html?step=3';
          if (retryBtn) {
            retryBtn.addEventListener('click', () => {
              window.location.href = 'checkout.html?step=3';
            });
          }
        } else {
          if (eyebrowEl) eyebrowEl.textContent = 'ZIGVIN / PAYMENT PENDING';
          if (titleEl) titleEl.textContent = 'Payment Not Confirmed Yet';
          if (copyEl) {
            copyEl.textContent = 'Payment not confirmed yet. You can try Paystack again or switch to another payment method.';
          }
          if (otherWayLink && orderId) {
            otherWayLink.href = `checkout.html?step=3&replaceOrder=${encodeURIComponent(orderId)}`;
          }
          if (retryBtn) {
            retryBtn.addEventListener('click', async () => {
              if (!orderId) {
                window.location.href = 'checkout.html?step=3';
                return;
              }
              retryBtn.disabled = true;
              retryBtn.textContent = 'Opening Paystack...';
              try {
                const retryRes = await apiPost('/api/payments/paystack/retry', {
                  orderNumber: orderId,
                  reference: paystackRef,
                  method: paymentMethod || 'paystack'
                });
                if (retryRes?.alreadyPaid) {
                  window.location.reload();
                  return;
                }
                if (retryRes?.authorizationUrl) {
                  window.location.href = retryRes.authorizationUrl;
                  return;
                }
                window.location.href = 'checkout.html?step=3';
              } catch {
                window.location.href = 'checkout.html?step=3';
              }
            });
          }
        }
      }
    }
  } else if (copyEl) {
    if (paymentMethod === 'bank_transfer') {
      let bankLine = '';
      try {
        const cfg = await apiGet('/api/config/public');
        const bank = cfg?.bankDetails;
        if (bank?.bankName) {
          bankLine = ` Transfer to ${bank.bankName} (${bank.accountName}${bank.accountNumber ? `, ${bank.accountNumber}` : ''}).`;
        }
      } catch {}
      copyEl.textContent = `Use ${orderId} as your payment reference. Your order is held for 24 hours while we confirm your transfer.${bankLine}`;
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
