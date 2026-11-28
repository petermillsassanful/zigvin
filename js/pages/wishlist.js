import { runPageInit } from '../core/page-safety.js';
import ZigvinStore, { getWishlist, removeFromWishlist, clearWishlist, addToCart } from '../core/store.js';
import { getProductById } from '../data/products.js';
import { renderProductCard, initProductImageFallbacks, initProductActions } from '../components/product-card.js';
import { showToast } from '../components/toast.js';
import { formatPrice } from '../core/utils.js';

// Ensure safety globals for page-safety check
if (typeof window !== 'undefined') {
  if (typeof window.ZigvinStore === 'undefined') window.ZigvinStore = ZigvinStore;
  if (typeof window.formatPrice === 'undefined') window.formatPrice = formatPrice;
}

const $ = (selector) => document.querySelector(selector);
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
let sortMode = 'date';

function normalizeWishlistItem(saved, index) {
  if (!saved) return null;
  const id = typeof saved === 'string' ? saved : (saved.id || '');
  if (!id) return null;

  const fromDb = getProductById(id);
  const base = fromDb || (typeof saved === 'object' ? saved : null);
  if (!base) return null;

  const product = {
    id: String(base.id || id),
    name: base.name || 'ZIGVIN Product',
    price: Number(base.price) || 0,
    originalPrice: Number(base.originalPrice) || Number(base.price) || 0,
    discount: Number(base.discount) || 0,
    isNew: Boolean(base.isNew),
    stock: Number(base.stock) || 10,
    brand: base.brand || 'ZIGVIN',
    category: base.category || 'all',
    categoryLabel: base.categoryLabel || 'Electronics',
    rating: Number(base.rating) || 4.5,
    reviewCount: Number(base.reviewCount) || 12,
    thumbnail: base.thumbnail || (Array.isArray(base.images) && base.images[0]) || 'assets/images/placeholder.svg',
    images: Array.isArray(base.images) && base.images.length ? base.images : [base.thumbnail || 'assets/images/placeholder.svg'],
    ...base
  };

  return {
    product,
    id: product.id,
    index,
    savedAt: saved.savedAt || ''
  };
}

function entries() {
  return getWishlist()
    .map((saved, index) => normalizeWishlistItem(saved, index))
    .filter(Boolean);
}

function sortedItems() {
  const items = entries();
  if (sortMode === 'price-asc') items.sort((a, b) => (a.product.price || 0) - (b.product.price || 0));
  if (sortMode === 'price-desc') items.sort((a, b) => (b.product.price || 0) - (a.product.price || 0));
  if (sortMode === 'name') items.sort((a, b) => String(a.product.name || '').localeCompare(String(b.product.name || '')));
  if (sortMode === 'date') items.sort((a, b) => (Date.parse(b.savedAt) || b.index) - (Date.parse(a.savedAt) || a.index));
  return items;
}

function render() {
  const items = sortedItems();
  const grid = $('#wishlist-grid');
  const empty = $('#wishlist-empty');
  const countLabel = $('#wishlist-count-label');
  if (countLabel) countLabel.textContent = `${items.length} ${items.length === 1 ? 'item' : 'items'} saved`;

  const syncNote = $('#wishlist-sync-note');
  if (syncNote) syncNote.hidden = ZigvinStore.isLoggedIn();
  const signIn = $('#wishlist-sign-in');
  if (signIn) signIn.hidden = ZigvinStore.isLoggedIn();

  if (empty) empty.hidden = items.length > 0;
  if (!grid) return;
  grid.hidden = items.length === 0;

  if (!items.length) {
    grid.replaceChildren();
    return;
  }

  grid.innerHTML = items.map(({ product }) => renderProductCard(product)).join('');
  grid.querySelectorAll('.product-card').forEach((card) => {
    const cardId = card.dataset.id;
    const product = getProductById(cardId) || items.find((it) => it.id === cardId)?.product;
    if (!product) return;

    const heart = card.querySelector('[data-wishlist]');
    if (heart) {
      heart.setAttribute('aria-label', `Remove ${product.name} from wishlist`);
      heart.setAttribute('aria-pressed', 'true');
      heart.classList.add('active');
    }
    const quick = card.querySelector('[data-quick-view]');
    quick?.classList.add('quick-view-btn');
    const footer = card.querySelector('.product-card-footer');
    if (footer) {
      footer.innerHTML = `<div class="wishlist-card-actions"><button class="btn btn-primary btn-block btn-sm" type="button" data-move-to-cart="${escape(product.id)}">Move to Cart</button><button class="btn btn-ghost btn-block btn-sm wishlist-card-remove" type="button" data-remove-wishlist="${escape(product.id)}">Remove from Wishlist</button></div>`;
    }
  });

  initProductActions(grid);
  initProductImageFallbacks(grid);

  grid.querySelectorAll('[data-wishlist]').forEach((button) => {
    const wishId = button.dataset.wishlist;
    if (!wishId) return;
    button.replaceWith(button.cloneNode(true));
    const activeButton = grid.querySelector(`[data-wishlist="${CSS.escape(wishId)}"]`);
    activeButton?.addEventListener('click', () => {
      const card = activeButton.closest('.product-card');
      card?.classList.add('removing');
      window.setTimeout(() => removeFromWishlist(wishId), 300);
    });
  });

  grid.querySelectorAll('[data-move-to-cart]').forEach((button) => button.addEventListener('click', () => {
    const moveId = button.dataset.moveToCart;
    const product = getProductById(moveId) || items.find((it) => it.id === moveId)?.product;
    if (!product) return;
    addToCart(product, 1, '');
    removeFromWishlist(product.id);
    showToast('Moved to cart!', 'success');
  }));

  grid.querySelectorAll('[data-remove-wishlist]').forEach((button) => button.addEventListener('click', () => {
    const removeId = button.dataset.removeWishlist;
    const card = button.closest('.product-card');
    card?.classList.add('removing');
    window.setTimeout(() => removeFromWishlist(removeId), 300);
  }));
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    return copied;
  }
}

function init() {
  render();
  window.addEventListener('wishlist:updated', render);
  window.addEventListener('currency:changed', render);

  const sortEl = $('#wishlist-sort');
  if (sortEl) {
    sortEl.addEventListener('change', (event) => {
      sortMode = event.target.value;
      render();
    });
  }

  const shareBtn = $('#share-wishlist');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      const items = entries();
      const base = location.href.split('?')[0];
      const ids = items.map((item) => item.id).join(',');
      const shareUrl = ids ? `${base}?items=${encodeURIComponent(ids)}` : base;
      const copied = await copyText(shareUrl);
      showToast(copied ? 'Wishlist link copied! Anyone with this link will see your saved items.' : 'Could not copy the wishlist link.', copied ? 'success' : 'error');
    });
  }

  const moveAllBtn = $('#move-all-to-cart');
  if (moveAllBtn) {
    moveAllBtn.addEventListener('click', () => {
      const items = entries();
      if (!items.length) {
        showToast('Your wishlist is empty.', 'info');
        return;
      }
      items.forEach(({ product }) => addToCart(product, 1, ''));
      clearWishlist();
      showToast('All items added to cart!', 'success');
      window.setTimeout(() => { location.href = 'cart.html'; }, 1500);
    });
  }
}

runPageInit('wishlist', init);
