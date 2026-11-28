import ZigvinStore from '../core/store.js';
import { formatPrice, getStarRating } from '../core/utils.js';
import { showToast } from './toast.js';
import { initProductImageFallbacks } from './product-card.js';

const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
let dialog;
let selectedVariants = {};
let quantity = 1;

function variantGroups(product) {
  const groups = [...new Set((product.variants || []).map((variant) => variant.type))];
  return groups.map((type) => {
    const variants = product.variants.filter((variant) => variant.type === type);
    const selectedIndex = Math.max(0, variants.findIndex((variant) => variant.available));
    return `<fieldset class="quick-view-variant-group"><legend>${escapeHTML(type[0].toUpperCase() + type.slice(1))}: <span data-variant-label="${escapeHTML(type)}">${escapeHTML(variants.find((variant) => variant.available)?.label || variants[0]?.label || '')}</span></legend><div class="quick-view-variant-options">${variants.map((variant, index) => `<button class="quick-view-variant ${type === 'color' ? 'is-color' : ''} ${index === selectedIndex ? 'is-selected' : ''}" type="button" data-variant-id="${escapeHTML(variant.id)}" data-variant-type="${escapeHTML(type)}" data-variant-label-value="${escapeHTML(variant.label)}" data-price-modifier="${Number(variant.priceModifier) || 0}" ${variant.available ? '' : 'disabled'} aria-pressed="${index === selectedIndex}">${type === 'color' ? `<span class="quick-view-swatch" aria-hidden="true" style="--swatch:${escapeHTML(variant.label.toLowerCase().includes('white') || variant.label.toLowerCase().includes('silver') ? '#e9e9e9' : variant.label.toLowerCase().includes('blue') ? '#425a86' : variant.label.toLowerCase().includes('red') ? '#c92737' : '#242424')}"></span><span class="sr-only">${escapeHTML(variant.label)}</span>` : escapeHTML(variant.label)}</button>`).join('')}</div></fieldset>`;
  }).join('');
}

function openQuickView(product) {
  if (!product) return;
  const variantTypes = [...new Set((product.variants || []).map((variant) => variant.type))];
  selectedVariants = Object.fromEntries(variantTypes.map((type) => [type, product.variants.find((variant) => variant.type === type && variant.available)]).filter(([, variant]) => variant));
  quantity = 1;
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'quick-view-dialog';
    dialog.setAttribute('aria-labelledby', 'quick-view-title');
    document.body.append(dialog);
  }
  const images = product.images?.length ? product.images : [product.thumbnail];
  const specs = Object.entries(product.specs || {}).slice(0, 3);
  const stockText = product.stock > 10 ? 'In stock' : product.stock > 0 ? `Only ${product.stock} left` : 'Out of stock';
  const price = product.price;
  dialog.innerHTML = `<button class="quick-view-close" type="button" aria-label="Close quick view">×</button><div class="quick-view-layout"><div class="quick-view-gallery"><div class="quick-view-media"><img data-main-image src="${escapeHTML(images[0])}" alt="${escapeHTML(product.name)}" loading="lazy" decoding="async"></div><div class="quick-view-thumbnails" aria-label="Product images">${images.slice(0, 3).map((image, index) => `<button type="button" class="quick-view-thumb ${index === 0 ? 'is-active' : ''}" data-image-src="${escapeHTML(image)}" aria-label="View image ${index + 1}"><img src="${escapeHTML(image)}" alt="" loading="lazy"></button>`).join('')}</div></div><div class="quick-view-info"><p class="product-card-brand">${escapeHTML(product.brand)}</p><h2 id="quick-view-title">${escapeHTML(product.name)}</h2><div class="quick-view-rating">${getStarRating(product.rating)}<strong>${Number(product.rating).toFixed(1)}</strong><span>${Number(product.reviewCount).toLocaleString()} reviews</span></div><p class="quick-view-stock ${product.stock > 10 ? 'is-in-stock' : product.stock > 0 ? 'is-low-stock' : 'is-out-stock'}"><span aria-hidden="true"></span>${stockText}</p><div class="quick-view-price"><strong data-quick-price data-price-ghs="${price}">${formatPrice(price)}</strong>${product.discount > 0 ? `<del data-price-ghs="${product.originalPrice}">${formatPrice(product.originalPrice)}</del><span class="badge badge-sale">-${product.discount}%</span>` : ''}</div><p class="quick-view-tax">Price includes all taxes</p><div class="quick-view-variants">${variantGroups(product)}</div><div class="quick-view-quantity"><span>Quantity</span><div><button type="button" data-qty="-1" aria-label="Decrease quantity" ${product.stock <= 1 ? 'disabled' : ''}>−</button><output data-quantity aria-live="polite">1</output><button type="button" data-qty="1" aria-label="Increase quantity" ${product.stock <= 1 ? 'disabled' : ''}>+</button></div></div><div class="quick-view-actions"><button class="btn btn-primary btn-xl btn-block" type="button" data-quick-add ${product.stock ? '' : 'disabled'}>Add to Cart</button><a class="btn btn-outline btn-lg btn-block" href="product.html?id=${encodeURIComponent(product.id)}">View Full Details</a></div><button class="quick-view-wishlist" type="button" data-quick-wishlist aria-pressed="${ZigvinStore.isInWishlist(product.id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.4-8.8 11-8.8 11s-8.8-5.6-8.8-11a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></svg><span>${ZigvinStore.isInWishlist(product.id) ? 'Saved to Wishlist' : 'Add to Wishlist'}</span></button><div class="quick-view-specs"><h3>At a glance</h3><dl>${specs.map(([key, value]) => `<div><dt>${escapeHTML(key)}</dt><dd>${escapeHTML(value)}</dd></div>`).join('')}</dl></div></div></div>`;
  initProductImageFallbacks(dialog);
  dialog.querySelectorAll('.quick-view-thumb img').forEach((image) => image.addEventListener('error', () => { image.closest('.quick-view-thumb').hidden = true; }, { once: true }));
  const selectedModifier = Object.values(selectedVariants).reduce((sum, variant) => sum + (Number(variant.priceModifier) || 0), 0);
  const finalPrice = Math.max(0, product.price + selectedModifier);
  const quickPriceEl = dialog.querySelector('[data-quick-price]');
  quickPriceEl.textContent = formatPrice(finalPrice);
  quickPriceEl.dataset.priceGhs = finalPrice;
  dialog.showModal();
  document.body.classList.add('modal-open');
  dialog.querySelector('.quick-view-close').onclick = () => dialog.close();
  dialog.onclick = (event) => { if (event.target === dialog) dialog.close(); };
  dialog.querySelector('.quick-view-close').focus();
  dialog.querySelectorAll('[data-image-src]').forEach((button) => button.addEventListener('click', () => {
    const mainImage = dialog.querySelector('[data-main-image]');
    if (mainImage) mainImage.src = button.dataset.imageSrc;
    dialog.querySelectorAll('.quick-view-thumb').forEach((thumb) => thumb.classList.toggle('is-active', thumb === button));
  }));
  dialog.querySelectorAll('[data-variant-id]').forEach((button) => button.addEventListener('click', () => {
    dialog.querySelectorAll(`[data-variant-type="${CSS.escape(button.dataset.variantType)}"]`).forEach((option) => { option.classList.toggle('is-selected', option === button); option.setAttribute('aria-pressed', String(option === button)); });
    dialog.querySelector(`[data-variant-label="${CSS.escape(button.dataset.variantType)}"]`).textContent = button.dataset.variantLabelValue;
    selectedVariants[button.dataset.variantType] = product.variants.find((variant) => variant.id === button.dataset.variantId);
    const modifier = Object.values(selectedVariants).reduce((sum, variant) => sum + (Number(variant?.priceModifier) || 0), 0);
    const finalVPrice = Math.max(0, product.price + modifier);
    const pEl = dialog.querySelector('[data-quick-price]');
    if (pEl) {
      pEl.textContent = formatPrice(finalVPrice);
      pEl.dataset.priceGhs = finalVPrice;
    }
  }));
  dialog.querySelectorAll('[data-qty]').forEach((button) => button.addEventListener('click', () => {
    quantity = Math.max(1, Math.min(product.stock || 1, quantity + Number(button.dataset.qty)));
    dialog.querySelector('[data-quantity]').textContent = String(quantity);
    dialog.querySelector('[data-qty="-1"]').disabled = quantity <= 1;
    dialog.querySelector('[data-qty="1"]').disabled = quantity >= product.stock;
  }));
  dialog.querySelector('[data-quick-add]').addEventListener('click', () => {
    const chosen = Object.values(selectedVariants);
    const modifier = chosen.reduce((sum, variant) => sum + (Number(variant?.priceModifier) || 0), 0);
    const variantLabel = chosen.map((variant) => variant.label).join(' / ');
    ZigvinStore.addToCart({ ...product, price: Math.max(0, product.price + modifier) }, quantity, variantLabel);
    showToast('Added to cart', 'success');
    dialog.close();
  });
  dialog.querySelector('[data-quick-wishlist]').addEventListener('click', (event) => {
    const saved = ZigvinStore.toggleWishlist(product).some((item) => item.id === product.id);
    event.currentTarget.setAttribute('aria-pressed', String(saved));
    event.currentTarget.querySelector('span').textContent = saved ? 'Saved to Wishlist' : 'Add to Wishlist';
    event.currentTarget.setAttribute('aria-pressed', String(saved));
    showToast(saved ? 'Saved to your wishlist.' : 'Removed from your wishlist.', 'success');
  });
}

export function initQuickViewModal() {
  document.addEventListener('product:quick-view', (event) => openQuickView(event.detail));
  document.addEventListener('click', (event) => {
    const button = event.target.closest('.quick-view-btn, [data-quick-view]');
    if (!button) return;
    const product = window.ZigvinProducts?.getProductById(button.dataset.productId || button.dataset.quickView);
    if (product) openQuickView(product);
  });
  document.addEventListener('close', (event) => {
    if (event.target?.classList?.contains('quick-view-dialog')) document.body.classList.remove('modal-open');
  }, true);
  document.addEventListener('cancel', (event) => {
    if (event.target?.classList?.contains('quick-view-dialog')) document.body.classList.remove('modal-open');
  }, true);
}

export const openModal = (overlay) => {
  const element = typeof overlay === 'string' ? document.querySelector(overlay) : overlay;
  if (!element) return false;
  element.classList.add('active'); element.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
  element.querySelector('[data-modal-close]')?.focus(); return true;
};
export const closeModal = (overlay) => {
  const element = typeof overlay === 'string' ? document.querySelector(overlay) : overlay;
  if (!element) return false;
  element.classList.remove('active'); element.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; return true;
};
export const initModals = (root = document) => {
  root.querySelectorAll('[data-modal-open]').forEach((button) => button.addEventListener('click', () => openModal(button.dataset.modalOpen)));
  root.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', () => closeModal(overlay)));
    overlay.addEventListener('click', (event) => { if (event.target === overlay) closeModal(overlay); });
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') root.querySelectorAll('.modal-overlay.active').forEach(closeModal); });
};
