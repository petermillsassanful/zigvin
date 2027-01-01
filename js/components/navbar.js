import { getCartCount, getCartTotal, getWishlistCount, getUser, setStorageItem } from '../core/store.js';
import { apiPost } from '../core/api.js';
import { formatPrice, getUserCurrency, CURRENCY_SYMBOLS } from '../core/utils.js';
import { initSearch } from './search.js';
import { initCartDrawer } from './cart-drawer.js';
import { initQuickViewModal } from './modal.js';
import { showToast } from './toast.js';
import { initCurrencySelector } from './currency-selector.js';
import { initCookieConsent } from './cookie-consent.js';

const initNavbar = () => {
  const header = document.querySelector('#site-header');
  const sticky = document.querySelector('.main-nav');
  const toggle = document.querySelector('[data-menu-toggle]');
  const closeButton = document.querySelector('[data-menu-close]');
  const drawer = document.querySelector('#mobile-drawer');
  const overlay = document.querySelector('#mobile-drawer-overlay');

  const updateBadges = () => {
    const cartCount = getCartCount();
    const wishlistCount = getWishlistCount();
    document.querySelectorAll('[data-cart-count], .cart-badge').forEach((badge) => {
      badge.textContent = String(cartCount);
      badge.hidden = cartCount === 0;
      badge.style.display = cartCount === 0 ? 'none' : 'flex';
    });
    document.querySelectorAll('[data-wishlist-count], .wishlist-badge').forEach((badge) => {
      badge.textContent = String(wishlistCount);
      badge.hidden = wishlistCount === 0;
      badge.style.display = wishlistCount === 0 ? 'none' : 'flex';
    });
    document.querySelectorAll('[data-cart-total], .cart-total').forEach((total) => {
      total.textContent = formatPrice(getCartTotal());
    });
  };


  const updateNavbarUserState = () => {
    const accountEl = document.querySelector('.navbar-account');
    if (!accountEl) return;
    const user = getUser();
    accountEl.replaceChildren();
    accountEl.classList.add('navbar-account');
    accountEl.href = user ? 'account.html' : 'login.html';
    accountEl.setAttribute('aria-label', user ? `Account for ${user.firstName || 'member'}` : 'Sign in to your account');
    if (user) {
      const avatar = document.createElement('span');
      avatar.className = 'nav-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = `${user.firstName?.[0] || 'Z'}${user.lastName?.[0] || ''}`.toUpperCase();
      accountEl.append(avatar);
      const copy = document.createElement('span');
      copy.className = 'nav-account-text';
      const greeting = document.createElement('span'); greeting.className = 'nav-account-greeting'; greeting.textContent = `Hello, ${user.firstName || 'Member'}`;
      const sub = document.createElement('span'); sub.className = 'nav-account-sub'; sub.textContent = 'Account & Orders';
      copy.append(greeting, sub); accountEl.append(copy);
    } else {
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>';
      accountEl.append(icon);
      const copy = document.createElement('span'); copy.className = 'nav-account-text';
      const greeting = document.createElement('span'); greeting.className = 'nav-account-greeting'; greeting.textContent = 'Hello, Sign In';
      const sub = document.createElement('span'); sub.className = 'nav-account-sub'; sub.textContent = 'Account & Orders';
      copy.append(greeting, sub); accountEl.append(copy);
    }
    const mobileUser = document.querySelector('[data-mobile-user]');
    if (mobileUser) mobileUser.innerHTML = user
      ? `<span class="mobile-user-greeting">Signed in as <strong>${user.firstName || 'ZIGVIN member'}</strong></span><a href="account.html">My account</a><a href="wishlist.html">Wishlist</a><a href="cart.html">Cart</a>`
      : '<a href="login.html">Sign in</a><a href="wishlist.html">Wishlist</a><a href="cart.html">Cart</a>';
  };

  const updateCurrencyDisplay = () => {
    const currency = getUserCurrency();
    const symbol = CURRENCY_SYMBOLS[currency] || 'GH₵';
    document.querySelectorAll('.nav-currency-label')
      .forEach(el => el.textContent = symbol);
  };

  const onScroll = () => {
    const isStuck = window.scrollY > 36;
    sticky?.classList.toggle('is-stuck', isStuck);
    header?.classList.toggle('is-scrolled', isStuck);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('cart:updated', updateBadges);
  window.addEventListener('wishlist:updated', updateBadges);
  window.addEventListener('currency:changed', () => {
    updateCurrencyDisplay();
    updateBadges();
  });
  updateBadges();
  updateNavbarUserState();
  updateCurrencyDisplay();
  initCurrencySelector();
  window.addEventListener('user:login', updateNavbarUserState);
  window.addEventListener('user:logout', updateNavbarUserState);
  const mobileUser = document.querySelector('[data-mobile-user]');
  if (mobileUser) {
    const user = getUser();
    mobileUser.innerHTML = user
      ? `<span class="mobile-user-greeting">Signed in as <strong>${user.firstName || 'ZIGVIN member'}</strong></span><a href="account.html">My account</a><a href="wishlist.html">Wishlist</a><a href="cart.html">Cart</a>`
      : '<a href="login.html">Sign in</a><a href="wishlist.html">Wishlist</a><a href="cart.html">Cart</a>';
  }

  const closeDrawer = (restoreFocus = false) => {
    drawer?.classList.remove('is-open');
    overlay?.classList.remove('is-open');
    drawer?.setAttribute('aria-hidden', 'true');
    overlay?.setAttribute('aria-hidden', 'true');
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'Open navigation');
    document.body.classList.remove('drawer-open');
    if (restoreFocus) toggle?.focus();
  };

  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    drawer?.setAttribute('aria-hidden', String(!open));
    overlay?.setAttribute('aria-hidden', String(!open));
    drawer?.classList.toggle('is-open', open);
    overlay?.classList.toggle('is-open', open);
    document.body.classList.toggle('drawer-open', open);
    if (open) closeButton?.focus();
  });
  closeButton?.addEventListener('click', () => closeDrawer(true));
  overlay?.addEventListener('click', () => closeDrawer(true));
  drawer?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => closeDrawer()));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') closeDrawer(true);
  });

  const pathname = window.location.pathname.split('/').pop() || 'index.html';
  const searchParams = new URLSearchParams(window.location.search);
  if (pathname === 'product.html' && window.ZigvinProducts) {
    const product = window.ZigvinProducts.getProductById(searchParams.get('id'));
    if (product) searchParams.set('category', product.category);
  }
  document.querySelectorAll('.category-link').forEach((link) => {
    const url = new URL(link.href, window.location.href);
    const linkParams = url.searchParams;
    const isAllLink = url.pathname.split('/').pop() === 'shop.html' && !linkParams.has('category') && !linkParams.has('new') && !linkParams.has('sale');
    const isShopContext = pathname === 'shop.html' || pathname === 'product.html';
    let isActive = pathname === 'index.html' && isAllLink;
    if (isShopContext) {
      const category = searchParams.get('category');
      if (category) isActive = linkParams.get('category') === category;
      else if (searchParams.get('new') === 'true') isActive = linkParams.get('new') === 'true';
      else if (searchParams.get('sale') === 'true') isActive = linkParams.get('sale') === 'true';
      else isActive = isAllLink;
    }
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  document.querySelectorAll('[data-category-scroll]').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelector('#category-scroll')?.scrollBy({
        left: Number(button.dataset.categoryScroll) * 240,
        behavior: 'smooth'
      });
    });
  });

  document.querySelectorAll('.newsletter-form').forEach((form) => form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = form.querySelector('input[type="email"]');
    const email = input?.value.trim();
    if (!input || !email || !input.checkValidity()) { input?.reportValidity(); return; }
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn?.textContent;
    if (submitBtn) { submitBtn.textContent = 'Sending...'; submitBtn.disabled = true; }
    try {
      await apiPost('/api/newsletter/subscribe', { email, source: 'footer' });
      setStorageItem('zigvin_newsletter', email);
      const feedback = form.parentElement.querySelector('.footer-newsletter-feedback');
      if (feedback) feedback.textContent = 'You are subscribed. Check your inbox for 10% off.';
      form.reset();
      showToast('You are subscribed. Check your inbox.', 'success');
    } catch (err) {
      if (err.isNetworkError) {
        setStorageItem('zigvin_newsletter', email);
        const feedback = form.parentElement.querySelector('.footer-newsletter-feedback');
        if (feedback) feedback.textContent = 'Saved locally. Check back when online.';
        form.reset();
        showToast('Subscription saved locally.', 'success');
      } else {
        showToast(err.message || 'We could not save your subscription. Please try again.', 'error');
      }
    } finally {
      if (submitBtn) { submitBtn.textContent = originalText; submitBtn.disabled = false; }
    }
  }));

  const initFooterSmsSignup = () => {
    const footerColumn = document.querySelector('.footer-column[aria-labelledby="footer-newsletter-heading"]');
    if (!footerColumn || footerColumn.querySelector('.sms-newsletter-form')) return;

    const form = document.createElement('form');
    form.className = 'sms-newsletter-form';
    form.noValidate = true;
    form.innerHTML = `
      <label class="sr-only" for="footer-sms-phone">Ghana phone number for SMS deals and news</label>
      <input id="footer-sms-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="Ghana phone for SMS news" required>
      <button type="submit">Get SMS</button>
    `;
    const feedback = document.createElement('p');
    feedback.className = 'footer-newsletter-feedback';
    feedback.setAttribute('aria-live', 'polite');

    const anchor = footerColumn.querySelector('.footer-contact');
    footerColumn.insertBefore(form, anchor || null);
    footerColumn.insertBefore(feedback, anchor || null);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const input = form.querySelector('input[type="tel"]');
      const raw = input?.value.trim() || '';
      const cleaned = raw.replace(/[\s\-().]/g, '');
      const valid = /^(?:0\d{9}|\+?233\d{9}|00233\d{9})$/.test(cleaned);
      if (!input || !valid) {
        input?.setAttribute('aria-invalid', 'true');
        feedback.textContent = 'Enter a valid Ghana number, e.g. 024 000 0000.';
        input?.focus();
        return;
      }
      input.removeAttribute('aria-invalid');

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalText = submitBtn?.textContent;
      if (submitBtn) { submitBtn.textContent = 'Sending...'; submitBtn.disabled = true; }
      feedback.textContent = '';

      try {
        await apiPost('/api/sms/subscribe', { phone: raw, source: 'footer' });
        feedback.textContent = 'Subscribed. Daily deals and news will arrive by SMS.';
        form.reset();
        showToast('You are subscribed to SMS deals.', 'success');
      } catch (err) {
        feedback.textContent = err.message || 'Could not subscribe. Please try again.';
        showToast(err.message || 'SMS subscription failed.', 'error');
      } finally {
        if (submitBtn) { submitBtn.textContent = originalText; submitBtn.disabled = false; }
      }
    });
  };
  initFooterSmsSignup();

  function setActiveNavLink() {
    const page = document.body.dataset.page;
    document.querySelectorAll('.nav-link, .category-link, .mobile-drawer-links a').forEach(link => {
      link.classList.remove('active');
      if (link.dataset.page === page) {
        link.classList.add('active');
      }
    });
  }
  setActiveNavLink();

  initSearch();
  initCartDrawer();
  initQuickViewModal();
  initCookieConsent();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initNavbar, { once: true });
} else {
  initNavbar();
}

export default initNavbar;
