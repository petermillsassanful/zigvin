import { runPageInit } from '../core/page-safety.js';
// ZIGVIN | Homepage JS | Phase 3
import ZigvinStore, { setStorageItem } from '../core/store.js';
import { apiPost } from '../core/api.js';
import { showToast } from '../components/toast.js';

window.ZigvinStore = ZigvinStore;
window.ZigvinToast = { show: showToast };

// Hero slider
function initHeroSlider() {
  const hero = document.querySelector('#home-hero');
  if (!hero) return;
  const slides = [...hero.querySelectorAll('[data-slide]')];
  const dots = [...hero.querySelectorAll('[data-slide-to]')];
  const previous = hero.querySelector('[data-hero-prev]');
  const next = hero.querySelector('[data-hero-next]');
  if (slides.length < 2) return;

  let activeIndex = Math.max(0, slides.findIndex((slide) => slide.classList.contains('active')));
  let intervalId;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const setActive = (index) => {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      const isActive = position === activeIndex;
      slide.classList.toggle('active', isActive);
      slide.setAttribute('aria-hidden', String(!isActive));
      slide.inert = !isActive;
    });
    dots.forEach((dot, position) => {
      const isActive = position === activeIndex;
      dot.classList.toggle('active', isActive);
      dot.setAttribute('aria-current', String(isActive));
    });
    hero.dataset.theme = activeIndex === 0 ? 'light' : 'dark';
  };
  const stop = () => { window.clearInterval(intervalId); intervalId = undefined; };
  const start = () => {
    stop();
    const interactionIsPaused = hero.matches(':hover') || hero.contains(document.activeElement);
    if (!reducedMotion && !interactionIsPaused) intervalId = window.setInterval(() => setActive(activeIndex + 1), 5000);
  };
  const navigate = (index) => { setActive(index); start(); };

  previous?.addEventListener('click', () => navigate(activeIndex - 1));
  next?.addEventListener('click', () => navigate(activeIndex + 1));
  dots.forEach((dot, index) => dot.addEventListener('click', () => navigate(index)));
  hero.addEventListener('mouseenter', stop);
  hero.addEventListener('mouseleave', start);
  hero.addEventListener('focusin', stop);
  hero.addEventListener('focusout', (event) => { if (!hero.contains(event.relatedTarget)) start(); });
  hero.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') navigate(activeIndex - 1);
    if (event.key === 'ArrowRight') navigate(activeIndex + 1);
  });
  setActive(activeIndex);
  start();
}

// Category navigation
function initCategoryCards() {
  document.querySelectorAll('.category-card').forEach((card) => {
    const type = card.querySelector('.category-type')?.textContent.trim().toLowerCase();
    if (type) card.setAttribute('aria-label', `Browse ${type}`);
  });
}

import { renderSkeletonCards } from '../core/utils.js';
import { renderProductCard, initProductActions, initProductImageFallbacks, refreshWishlistButtons } from '../components/product-card.js';
import { getBestSellers, getNewArrivals, getOnSale } from '../data/products.js';

function initCardEvents(container) {
  initProductActions(container);
  initProductImageFallbacks(container);
}

// Best sellers
function initBestSellers() {
  // Show skeletons immediately
  renderSkeletonCards('best-sellers-grid', 4);
  
  // Small delay so skeleton is visible (feels fast)
  setTimeout(() => {
    const products = window.ZigvinProducts?.getBestSellers(8) ?? getBestSellers(8);
    const grid = document.getElementById('best-sellers-grid');
    if (!grid) return;
    
    if (products.length === 0) {
      grid.innerHTML = '<p>No products found.</p>';
      return;
    }
    
    // Fade out skeletons, fade in real cards
    grid.style.opacity = '0';
    grid.style.transition = 'opacity 0.3s ease';
    
    setTimeout(() => {
      grid.innerHTML = products
        .map(p => renderProductCard(p))
        .join('');
      grid.style.opacity = '1';
      initCardEvents(grid);
    }, 300);
  }, 400); // 400ms minimum skeleton display
}

// New arrivals
function initNewArrivals() {
  // Show skeletons immediately
  renderSkeletonCards('new-arrivals-grid', 4);
  
  setTimeout(() => {
    const products = window.ZigvinProducts?.getNewArrivals(8) ?? getNewArrivals(8);
    const grid = document.getElementById('new-arrivals-grid');
    if (!grid) return;
    
    if (products.length === 0) {
      grid.innerHTML = '<p>No products found.</p>';
      return;
    }
    
    grid.style.opacity = '0';
    grid.style.transition = 'opacity 0.3s ease';
    
    setTimeout(() => {
      grid.innerHTML = products
        .map(p => renderProductCard(p))
        .join('');
      grid.style.opacity = '1';
      initCardEvents(grid);
    }, 300);
  }, 400);
}

// Sale products with inventory indicators
function initDealsSection() {
  // Show skeletons immediately
  renderSkeletonCards('deals-grid', 4);
  
  setTimeout(() => {
    const products = window.ZigvinProducts?.getOnSale(6) ?? getOnSale(6);
    const grid = document.getElementById('deals-grid');
    if (!grid) return;
    
    if (products.length === 0) {
      grid.innerHTML = '<p>No products found.</p>';
      return;
    }
    
    grid.style.opacity = '0';
    grid.style.transition = 'opacity 0.3s ease';
    
    setTimeout(() => {
      grid.innerHTML = products
        .map(p => renderProductCard(p, { showStock: true }))
        .join('');
      grid.style.opacity = '1';
      initCardEvents(grid);
    }, 300);
  }, 400);
}

// 24-hour sale countdown
function initCountdown(targetMs) {
  const timer = document.querySelector('#countdown-timer');
  if (!timer) return;
  const hours = timer.querySelector('[data-time-hours]');
  const minutes = timer.querySelector('[data-time-minutes]');
  const seconds = timer.querySelector('[data-time-seconds]');
  const update = () => {
    const remaining = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    if (hours) hours.textContent = String(Math.floor(remaining / 3600)).padStart(2, '0');
    if (minutes) minutes.textContent = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
    if (seconds) seconds.textContent = String(remaining % 60).padStart(2, '0');
    timer.setAttribute('aria-label', `${Math.floor(remaining / 3600)} hours, ${Math.floor((remaining % 3600) / 60)} minutes, ${remaining % 60} seconds remaining`);
    if (remaining === 0) window.clearInterval(intervalId);
  };
  const intervalId = window.setInterval(update, 1000);
  update();
}

// Newsletter signup
function initNewsletterForm() {
  const form = document.querySelector('#newsletter-form');
  const input = form?.querySelector('input[type="email"]');
  const feedback = document.querySelector('#newsletter-feedback');
  const confirmCard = document.querySelector('#newsletter-confirmation');
  const confirmedEmailEl = document.querySelector('#confirmed-email-address');
  const copyBtn = document.querySelector('#copy-promo-btn');
  const promoBadgeEl = document.querySelector('#welcome-promo-badge');
  if (!form || !input) return;

  let activePromoCode = '';

  // Copy promo code handler
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const codeToCopy = activePromoCode || promoBadgeEl?.textContent?.trim() || '';
      if (!codeToCopy || codeToCopy === 'Check email') return;
      navigator.clipboard.writeText(codeToCopy).then(() => {
        const original = copyBtn.textContent;
        copyBtn.textContent = 'Copied';
        copyBtn.classList.add('copied');
        setTimeout(() => {
          copyBtn.textContent = original;
          copyBtn.classList.remove('copied');
        }, 2000);
      }).catch(() => {
        copyBtn.textContent = codeToCopy;
        setTimeout(() => { copyBtn.textContent = 'Copy Code'; }, 2000);
      });
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = input.value.trim();
    input.value = email;
    input.removeAttribute('aria-invalid');

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      input.setAttribute('aria-invalid', 'true');
      if (feedback) feedback.textContent = 'Enter a valid email address to subscribe.';
      input.focus();
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn?.textContent;
    if (submitBtn) { submitBtn.textContent = 'Subscribing...'; submitBtn.disabled = true; }
    if (feedback) feedback.textContent = '';

    let success = false;
    let errorMessage = '';

    try {
      const data = await apiPost('/api/newsletter/subscribe', { email, source: 'homepage' });
      if (data.success) {
        success = true;
        activePromoCode = data.promoCode || '';
        if (promoBadgeEl && activePromoCode) {
          promoBadgeEl.textContent = activePromoCode;
          if (copyBtn) copyBtn.hidden = false;
        }
      }
    } catch (err) {
      if (err.isNetworkError) {
        try { setStorageItem('zigvin_newsletter', email); } catch {}
        success = true;
      } else {
        errorMessage = err.message || 'Subscription failed. Please try again.';
      }
    }

    if (submitBtn) { submitBtn.textContent = originalText; submitBtn.disabled = false; }

    if (success) {
      try { setStorageItem('zigvin_newsletter', email); } catch {}

      if (confirmedEmailEl) confirmedEmailEl.textContent = email;
      if (confirmCard) {
        confirmCard.hidden = false;
        confirmCard.removeAttribute('hidden');
      }
      form.style.display = 'none';
      if (feedback) feedback.textContent = '';
      const noteEl = document.querySelector('.newsletter-note');
      if (noteEl) noteEl.style.display = 'none';

      window.ZigvinToast?.show('You are subscribed. Check your inbox.', 'success');
    } else {
      if (feedback) feedback.textContent = errorMessage || 'Something went wrong. Please try again.';
      window.ZigvinToast?.show(errorMessage || 'Subscription failed. Please try again.', 'error');
    }
  });
}

// Horizontal scroll arrows for product rows
function initScrollArrows() {
  document.querySelectorAll('.products-scroll-row').forEach(row => {
    const wrap = row.parentElement;
    if (wrap.querySelector('.scroll-arrow')) return; // already added

    const prevBtn = document.createElement('button');
    prevBtn.className = 'scroll-arrow scroll-arrow-prev';
    prevBtn.type = 'button';
    prevBtn.setAttribute('aria-label', 'Scroll left');
    prevBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';

    const nextBtn = document.createElement('button');
    nextBtn.className = 'scroll-arrow scroll-arrow-next';
    nextBtn.type = 'button';
    nextBtn.setAttribute('aria-label', 'Scroll right');
    nextBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

    // Insert relative-positioned wrapper
    row.style.position = 'relative';
    wrap.style.position = 'relative';
    wrap.appendChild(prevBtn);
    wrap.appendChild(nextBtn);

    const scrollBy = () => row.clientWidth * 0.75;
    prevBtn.addEventListener('click', () => row.scrollBy({ left: -scrollBy(), behavior: 'smooth' }));
    nextBtn.addEventListener('click', () => row.scrollBy({ left: scrollBy(), behavior: 'smooth' }));

    const updateArrows = () => {
      prevBtn.hidden = row.scrollLeft < 20;
      nextBtn.hidden = row.scrollLeft + row.clientWidth >= row.scrollWidth - 20;
    };
    row.addEventListener('scroll', updateArrows, { passive: true });
    // Delay so product cards have loaded
    window.setTimeout(updateArrows, 800);
  });
}

function initBrandSlideshow() {
  const track = document.getElementById('brands-track');
  if (!track) return;

  // Make clicking a brand go to shop filtered by brand
  document.querySelectorAll('.brand-logo-item')
    .forEach(item => {
      item.addEventListener('click', () => {
        const brand = item.dataset.brand;
        const brandMap = {
          'lg': 'LG',
          'apple': 'Apple', 
          'samsung': 'Samsung',
          'sony': 'Sony',
          'huawei': 'Huawei',
          'gopro': 'GoPro',
          'jbl': 'JBL',
          'playstation': 'Sony',
          'tecno': 'Tecno',
          'instax': 'Fujifilm',
          'dji': 'DJI'
        };
        const brandName = brandMap[brand];
        if (brandName) {
          window.location.href = 
            `shop.html?brand=${encodeURIComponent(brandName)}`;
        }
      });
      
      // Add pointer cursor
      item.style.cursor = 'pointer';
    });

  // Recalculate animation duration based on 
  // actual track width for perfect speed
  const brandsSet = track.querySelector('.brands-set');
  if (brandsSet && brandsSet.offsetWidth > 0) {
    const setWidth = brandsSet.offsetWidth;
    // Target speed: ~80px per second
    const duration = Math.max(15, Math.round(setWidth / 80));
    track.style.animationDuration = `${duration}s`;
  }
}

runPageInit('home', () => {
  initHeroSlider();
  initCategoryCards();
  initBestSellers();
  initNewArrivals();
  initDealsSection();
  initBrandSlideshow();
  // Persist the countdown end-time so the timer survives page reloads
  const COUNTDOWN_KEY = 'zigvin_sale_end';
  const COUNTDOWN_DURATION = 24 * 60 * 60 * 1000; // 24 hours
  let saleEnd = Number(localStorage.getItem(COUNTDOWN_KEY));
  if (!saleEnd || saleEnd < Date.now()) {
    saleEnd = Date.now() + COUNTDOWN_DURATION;
    localStorage.setItem(COUNTDOWN_KEY, String(saleEnd));
  }
  initCountdown(saleEnd);
  initNewsletterForm();
  window.setTimeout(initScrollArrows, 1000); // after skeletons and products render
  window.addEventListener('wishlist:updated', () => refreshWishlistButtons());
});

export { renderProductCard, initHeroSlider, initBestSellers, initNewArrivals, initDealsSection, initCountdown, initBrandSlideshow };
