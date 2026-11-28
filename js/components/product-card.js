import ZigvinStore from '../core/store.js';
import { formatPrice, getStarRating } from '../core/utils.js';
import { showToast } from './toast.js';

const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const numberFormat = new Intl.NumberFormat('en-US');

export function renderProductCard(product, { showStock = false } = {}) {
  const badges = `${product.discount > 0 ? `<span class="badge badge-sale">-${escapeHTML(product.discount)}%</span>` : ''}${product.isNew ? '<span class="badge badge-new">New</span>' : ''}`;
  const sale = product.discount > 0 ? `<span class="price-original" data-price-ghs="${product.originalPrice}">${formatPrice(product.originalPrice)}</span><span class="price-badge">-${escapeHTML(product.discount)}%</span>` : '';
  const stock = showStock ? `<div class="stock-bar" aria-label="${escapeHTML(product.stock)} units remaining"><span class="stock-bar-fill" data-stock="${escapeHTML(product.stock)}"></span></div><p class="stock-label">Only ${escapeHTML(product.stock)} left in stock!</p>` : '';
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
    const product = window.ZigvinProducts?.getProductById(button.dataset.addCart);
    if (!product) return;
    ZigvinStore.addToCart(product, 1, '');
    showToast('Added to cart', 'success');
    button.classList.add('btn-added'); button.textContent = 'Added to cart';
    window.setTimeout(() => { button.classList.remove('btn-added'); button.textContent = 'Add to Cart'; }, 2000);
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
}
