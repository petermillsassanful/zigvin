import { getStorageItem, setStorageItem } from '../core/store.js';
import { formatPrice } from '../core/utils.js';
import { showToast } from '../components/toast.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

function readOrders() {
  try {
    const orders = JSON.parse(getStorageItem('zigvin_orders', '[]'));
    return Array.isArray(orders) ? orders : [];
  } catch {
    return [];
  }
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-GH', { dateStyle: 'medium' }).format(date);
}

function getStatusColor(status) {
  const map = {
    'Order Placed': 'info',
    'Payment Confirmed': 'info',
    'Processing': 'warning',
    'Shipped': 'info',
    'Out for Delivery': 'info',
    'Delivered': 'success',
    'Cancelled': 'error'
  };
  return map[status] || 'info';
}

function renderTrackingResult(order) {
  const result = document.querySelector('#track-result');
  const items = Array.isArray(order.items) ? order.items : [];
  const statusHistory = Array.isArray(order.statusHistory) && order.statusHistory.length
    ? order.statusHistory
    : [
        { status: 'Order Placed', description: 'Your order has been received and is being reviewed.', timestamp: order.createdAt || order.date, completed: true },
        { status: 'Payment Confirmed', description: 'Payment has been verified and your order is confirmed.', timestamp: order.createdAt || order.date, completed: true },
        { status: 'Processing', description: 'Your items are being picked and packed at our warehouse.', timestamp: order.updatedAt || order.date, current: order.status === 'Processing', completed: order.status !== 'Processing' },
        { status: 'Shipped', description: 'Your order is on its way.', completed: order.status === 'Shipped' || order.status === 'Out for Delivery' || order.status === 'Delivered' },
        { status: 'Out for Delivery', description: 'Your order is with the delivery agent.', completed: order.status === 'Out for Delivery' || order.status === 'Delivered' },
        { status: 'Delivered', description: 'Order delivered successfully.', completed: order.status === 'Delivered' }
      ];

  const address = order.shippingAddress || order.shipping || {};
  const addressString = [address.street, address.apartment, address.city, address.region, address.country].filter(Boolean).map(escapeHtml).join(', ') || 'Accra, Ghana';

  result.innerHTML = `
    <div class="track-card">
      <div class="track-header">
        <div>
          <p class="track-label">Order ID</p>
          <p class="track-value">${escapeHtml(order.orderId || '—')}</p>
        </div>
        <div>
          <p class="track-label">Tracking Number</p>
          <p class="track-value">${escapeHtml(order.trackingNumber || '—')}</p>
        </div>
        <div>
          <p class="track-label">Status</p>
          <span class="badge badge-${getStatusColor(order.status)}">${escapeHtml(order.status || 'Processing')}</span>
        </div>
        <div>
          <p class="track-label">Estimated Delivery</p>
          <p class="track-value track-delivery-date">${escapeHtml(order.estimatedDelivery || '5–7 business days')}</p>
        </div>
      </div>
      
      <div class="track-timeline">
        ${statusHistory.map((step, i) => `
          <div class="timeline-step ${step.completed ? 'completed' : ''} ${step.current ? 'current' : ''}">
            <div class="timeline-dot">
              ${step.completed ? 
                `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>` 
                : i + 1}
            </div>
            <div class="timeline-line ${i < statusHistory.length - 1 ? '' : 'hidden'}"></div>
            <div class="timeline-content">
              <p class="timeline-status">${escapeHtml(step.status)}</p>
              <p class="timeline-desc">
                ${escapeHtml(step.description || '')}
              </p>
              ${step.timestamp ? `
                <p class="timeline-time">
                  ${escapeHtml(new Date(step.timestamp).toLocaleString('en-GH'))}
                </p>` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="track-items">
        <p class="track-label">Items in this order</p>
        ${items.map(item => `
          <div class="track-item-row">
            <span>${escapeHtml(item.name)}</span>
            <span>x${Number(item.quantity) || 1}</span>
            <span>${formatPrice((Number(item.price) || 0) * (Number(item.quantity) || 1))}</span>
          </div>
        `).join('')}
      </div>

      <div class="track-address">
        <p class="track-label">Delivering to</p>
        <p>${addressString}</p>
      </div>
    </div>
  `;
}

function renderLocalOrder(order) {
  renderTrackingResult(order);
}

async function trackOrder(trackingNumber, email) {
  const resultDiv = document.querySelector('#track-result');
  const errorDiv = document.querySelector('#track-error');
  if (errorDiv) errorDiv.hidden = true;
  resultDiv.innerHTML = '<p class="tracking-searching" role="status">Searching...</p>';

  try {
    const params = new URLSearchParams({ 
      trackingNumber, 
      email: email || ''
    });
    if (!email) params.delete('email');

    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const apiBase = window.ZIGVIN_TRACKING_API || (isLocal ? 'http://localhost:3001' : '');
    const res = await fetch(
      `${apiBase}/api/orders/track?${params.toString()}`
    );
    const data = await res.json();

    if (data.success) {
      renderTrackingResult(data.order);
    } else {
      resultDiv.innerHTML = `
        <div class="track-error">
          <p>${escapeHtml(data.message || 'No order found with that tracking number.')}</p>
          <p>If you placed the order as a guest, check your confirmation email.</p>
        </div>
      `;
    }
  } catch (err) {
    // Server offline — try localStorage
    const orders = JSON.parse(
      localStorage.getItem('zigvin_orders') || '[]'
    );
    const order = orders.find(o => 
      o.trackingNumber === trackingNumber || o.orderId === trackingNumber
    );
    if (order) {
      renderLocalOrder(order);
    } else {
      resultDiv.innerHTML = `
        <div class="track-error">
          <p>Tracking service is temporarily offline.</p>
          <p>Please try again in a few minutes or contact support at support@zigvin.com</p>
        </div>
      `;
    }
  }
}

async function initOrderTracking() {
  const form = document.querySelector('#track-order-form');
  if (!form) return;
  const trackingInput = document.querySelector('#tracking-input');
  const emailInput = document.querySelector('#track-email');
  const prefill = new URLSearchParams(window.location.search).get('tracking');
  if (prefill && trackingInput) {
    trackingInput.value = prefill;
    trackOrder(prefill.trim().toUpperCase(), emailInput?.value?.trim() || '');
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const trackingNumber = trackingInput ? trackingInput.value.trim().toUpperCase() : '';
    const email = emailInput ? emailInput.value.trim() : '';

    if (!trackingNumber) {
      const errorDiv = document.querySelector('#track-error');
      if (errorDiv) {
        errorDiv.textContent = 'Enter your tracking number.';
        errorDiv.hidden = false;
      }
      trackingInput?.focus();
      return;
    }

    trackOrder(trackingNumber, email);
  });
}

function initContactForm() {
  const form = document.querySelector('#contact-form');
  if (!form) return;
  const feedback = document.querySelector('#contact-error');
  const requestedSubject = new URLSearchParams(location.search).get('subject');
  if (requestedSubject) {
    const subjectOption = [...form.elements.subject.options].find((option) => option.text.toLowerCase() === requestedSubject.toLowerCase());
    if (subjectOption) form.elements.subject.value = subjectOption.value;
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    feedback.hidden = true;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const subject = String(data.get('subject') || '').trim();
    const message = String(data.get('message') || '').trim();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !subject || message.length < 10) {
      feedback.textContent = 'Please complete each field with a valid name, email and message.';
      feedback.hidden = false;
      return;
    }
    let messages = [];
    try {
      const stored = JSON.parse(getStorageItem('zigvin_messages', '[]'));
      if (Array.isArray(stored)) messages = stored;
    } catch { messages = []; }
    messages.push({ name, email, subject, message, date: new Date().toISOString() });
    if (!setStorageItem('zigvin_messages', JSON.stringify(messages))) {
      feedback.textContent = 'We could not save your message right now. Please email support@zigvin.com.';
      feedback.hidden = false;
      return;
    }
    form.reset();
    showToast('Message sent. We’ll reply within one business day.', 'success');
  });
}

function initFaqAccordion() {
  const questions = [...document.querySelectorAll('.faq-question')];
  questions.forEach((button) => button.addEventListener('click', () => {
    const item = button.closest('.faq-item');
    const answer = item?.querySelector('.faq-answer');
    const shouldOpen = !item?.classList.contains('open');
    document.querySelectorAll('.faq-item.open').forEach((openItem) => {
      openItem.classList.remove('open');
      const openButton = openItem.querySelector('.faq-question');
      openButton?.setAttribute('aria-expanded', 'false');
      const openIcon = openButton?.querySelector('.faq-icon');
      if (openIcon) openIcon.textContent = '+';
      const openAnswer = openItem.querySelector('.faq-answer');
      openAnswer?.setAttribute('aria-hidden', 'true');
    });
    if (shouldOpen && item && answer) {
      item.classList.add('open');
      button.setAttribute('aria-expanded', 'true');
      const icon = button.querySelector('.faq-icon');
      if (icon) icon.textContent = '−';
      answer.setAttribute('aria-hidden', 'false');
    }
  }));
}

function init() {
  initOrderTracking();
  initContactForm();
  initFaqAccordion();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  try { init(); } catch (error) { console.error('ZIGVIN support page error:', error); }
}
