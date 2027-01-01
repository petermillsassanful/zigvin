import ZigvinStore from '../core/store.js';
import { apiGet } from '../core/api.js';
import { formatPrice, getStarRating } from '../core/utils.js';
import { showToast } from './toast.js';

const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const numberFormat = new Intl.NumberFormat('en-US');

const stockCache = new Map();
const pendingRoots = new Set();
let flushScheduled = false;

export async function fetchStockForIds(ids = []) {
  const unique = [...new Set(ids.map((id) => String(id || '').trim()).filter(Boolean))];
  if (!unique.length) return {};

  try {
    const res = await apiGet(`/api/catalog/stock?ids=${encodeURIComponent(unique.join(','))}`);
    const byId = res?.byId || {};
    for (const [id, info] of Object.entries(byId)) {
      stockCache.set(id, info);
    }
    return byId;
  } catch {
    return {};
  }
}

function applyStockToCards(root, stockMap) {
  if (!root || !stockMap) return;
  root.querySelectorAll('.product-card[data-id]').forEach((card) => {
    const id = card.dataset.id;
    const info = stockMap[id] || stockCache.get(id);
    if (!info) return;

    const badgesWrap = card.querySelector('.product-card-badges');
    const addBtn = card.querySelector('.btn-add-cart, [data-add-cart]');
    const stockLabel = card.querySelector('.stock-label');
    const stockBarFill = card.querySelector('.stock-bar-fill');
    const outOfStock = info.status === 'out_of_stock' || Number(info.stock) <= 0;

    card.classList.toggle('is-out-of-stock', outOfStock);

    if (badgesWrap) {
      let outBadge = badgesWrap.querySelector('[data-out-stock-badge]');
      if (outOfStock) {
        if (!outBadge) {
          outBadge = document.createElement('span');
          outBadge.className = 'badge badge-out';
          outBadge.dataset.outStockBadge = 'true';
          outBadge.textContent = 'Out of stock';
          badgesWrap.prepend(outBadge);
        }
      } else {
        outBadge?.remove();
      }
    }

    if (stockLabel) {
      if (outOfStock) {
        stockLabel.textContent = 'Out of stock';
      } else if (info.status === 'low_stock') {
        stockLabel.textContent = `Only ${info.stock} left`;
      } else {
        stockLabel.textContent = 'In stock';
      }
    }

    if (stockBarFill) {
      stockBarFill.style.width = outOfStock ? '0%' : `${Math.min(100, Number(info.stock) * 10)}%`;
    }

    if (addBtn) {
      if (outOfStock) {
        addBtn.disabled = true;
        addBtn.textContent = 'Out of stock';
      } else if (!addBtn.classList.contains('btn-added')) {
        addBtn.disabled = false;
        addBtn.textContent = 'Add to Cart';
      }
    }
  });
}

export function syncCardStock(root = document) {
  pendingRoots.add(root || document);
  if (flushScheduled) return;
  flushScheduled = true;

  queueMicrotask(async () => {
    flushScheduled = false;
    const roots = [...pendingRoots];
    pendingRoots.clear();

    const ids = [];
    for (const r of roots) {
      if (!r || typeof r.querySelectorAll !== 'function') continue;
      r.querySelectorAll('.product-card[data-id]').forEach((card) => {
        if (card.dataset.id) ids.push(card.dataset.id);
      });
    }

    if (!ids.length) return;
    const stockMap = await fetchStockForIds(ids);
    for (const r of roots) {
      applyStockToCards(r, stockMap);
    }
  });
}

export function renderProductCard(product, { showStock = false } = {}) {
  const badges = `${product.discount > 0 ? `<span class="badge badge-sale">-${escapeHTML(product.discount)}%</span>` : ''}${product.isNew ? '<span class="badge badge-new">New</span>' : ''}`;
  const sale = product.discount > 0 ? `<span class="price-original" data-price-ghs="${product.originalPrice}">${formatPrice(product.originalPrice)}</span><span class="price-badge">-${escapeHTML(product.discount)}%</span>` : '';
  const stock = showStock ? `<div class="stock-bar" aria-label="Stock status"><span class="stock-bar-fill" data-stock="${escapeHTML(product.stock)}"></span></div><p class="stock-label">${product.stock <= 3 ? `Only ${escapeHTML(product.stock)} left` : 'In stock'}</p>` : '';
  const href = `product.html?id=${encodeURIComponent(product.id)}`;
  return `<article class="product-card" data-id="${escapeHTML(product.id)}"><div class="product-card-image"><a class="product-card-image-link" href="${href}"><img src="${escapeHTML(product.thumbnail)}" alt="${escapeHTML(product.name)}" loading="lazy" decoding="async" onerror="this.onerror=null; this.style.background='#F5F5F5'; this.src='';"></a><div class="product-card-badges">${badges}</div><div class="product-card-actions"><button class="action-btn" type="button" data-wishlist="${escapeHTML(product.id)}" aria-label="Add ${escapeHTML(product.name)} to wishlist" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.4-8.8 11-8.8 11s-8.8-5.6-8.8-11a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></svg></button><button class="action-btn quick-view-btn" type="button" data-product-id="${escapeHTML(product.id)}" data-quick-view="${escapeHTML(product.id)}" aria-label="Quick view ${escapeHTML(product.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div></div><div class="product-card-body"><p class="product-card-brand">${escapeHTML(product.brand)}</p><h3 class="product-card-name"><a href="${href}">${escapeHTML(product.name)}</a></h3><div class="product-card-rating">${getStarRating(product.rating)}<span class="rating-value">${Number(product.rating).toFixed(1)}</span><span class="rating-count">(${numberFormat.format(product.reviewCount)})</span></div><div class="product-card-price"><span class="price-current" data-price-ghs="${product.price}">${formatPrice(product.price)}</span>${sale}</div>${stock}</div><div class="product-card-footer"><button class="btn btn-primary btn-block btn-add-cart" type="button" data-id="${escapeHTML(product.id)}" data-add-cart="${escapeHTML(product.id)}">Add to Cart</button></div></article>`;
}

export function initProductImageFallbacks(root = document) {
  root.querySelectorAll('.product-card-image img, .quick-view-media img').forEach((image) => {
    const fallback = () => { const node = document.createElement('div'); node.className = 'product-image-fallback'; node.setAttribute('role', 'img'); node.setAttribute('aria-label', `${image.alt} product image`); node.textContent = image.alt; image.replaceWith(node); };
    image.addEventListener('error', fallback, { once: true });
    if (image.complete && !image.naturalWidth) fallback();
  });
}

export function refreshWishlistButtons(root = document) {
  root.querySelectorAll('[data-wishlist]').forEach((button) => {
    const product = window.ZigvinProducts?.getProductById(button.dataset.wishlist);
    if (!product) return;
    const active = ZigvinStore.isInWishlist(product.id);
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

export function initProductActions(root = document) {
  root.querySelectorAll('[data-add-cart]').forEach((button) => button.addEventListener('click', () => {
    if (button.disabled) return;
    const product = window.ZigvinProducts?.getProductById(button.dataset.addCart);
    if (!product) return;
    const cached = stockCache.get(product.id);
    if (cached && (cached.status === 'out_of_stock' || cached.stock <= 0)) return;
    ZigvinStore.addToCart(product, 1, '');
    showToast(`Added ${product.name} to cart`, 'success');
    button.classList.add('btn-added');
    button.textContent = 'Added to cart';
    window.setTimeout(() => {
      if (!button.disabled) {
        button.classList.remove('btn-added');
        button.textContent = 'Add to Cart';
      }
    }, 2000);
  }));
  root.querySelectorAll('[data-wishlist]').forEach((button) => button.addEventListener('click', () => {
    const product = window.ZigvinProducts?.getProductById(button.dataset.wishlist);
    if (!product) return;
    const saved = ZigvinStore.toggleWishlist(product).some((item) => item.id === product.id);
    button.classList.toggle('active', saved);
    button.classList.remove('heart-pop'); void button.offsetWidth; button.classList.add('heart-pop');
    button.setAttribute('aria-pressed', String(saved));
    showToast(saved ? 'Saved to your wishlist.' : 'Removed from your wishlist.', 'success');
  }));
  root.querySelectorAll('[data-stock]').forEach((bar) => { bar.style.width = `${Math.min(80, Number(bar.dataset.stock) || 0)}%`; });
  refreshWishlistButtons(root);
  syncCardStock(root);
}
