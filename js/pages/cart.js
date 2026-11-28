import { runPageInit } from '../core/page-safety.js';
import { getCart, getCartSubtotal, getCartCount, getCartTotal, removeFromCart, updateQuantity, addToWishlist, getStorageItem, removeStorageItem, setStorageItem } from '../core/store.js';
import { formatPrice } from '../core/utils.js';
import { getProductById } from '../data/products.js';
import { showToast } from '../components/toast.js';

const $ = (selector) => document.querySelector(selector);
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const promoRates = { ZIGVIN10: .10, SAVE20: .20 };
let promoCode = getStorageItem('zigvin_promo_code') || '';
const countLabel = (count) => `${count} ${count === 1 ? 'item' : 'items'} in your cart`;
function getTotals() {
  const cart = getCart();
  const subtotal = getCartSubtotal();
  const discount = cart.reduce((sum, item) => sum + Math.max(0, (Number(item.originalPrice ?? item.price) - Number(item.price)) * Number(item.quantity)), 0);
  const code = promoCode.toUpperCase();
  const promo = promoRates[code] ? subtotal * promoRates[code] : 0;
  const shipping = code === 'FREESHIP' || subtotal >= 500 ? 0 : 75;
  const tax = Math.max(0, subtotal - promo) * .10;
  return { subtotal: subtotal + discount, discount, promo, shipping, tax, total: Math.max(0, subtotal - promo) + shipping + tax, saved: discount + promo };
}
function render() {
  const cart = getCart(); const empty = cart.length === 0;
  $('#cart-empty').hidden = !empty; $('#cart-layout').hidden = empty;
  $('#cart-subtitle').textContent = countLabel(getCartCount());
  if (empty) { removeStorageItem('zigvin_promo_code'); promoCode = ''; return; }
  $('#cart-items').innerHTML = cart.map((item) => {
    const itemTotal = Number(item.price) * Number(item.quantity);
    const was = Number(item.originalPrice) * Number(item.quantity);
    const variantText = item.variant ? `<p class="cart-item-variant">${escape(item.variant)}</p>` : '';
    const image = item.thumbnail || item.image || '';
    return `<article class="cart-item" data-cart-item="${escape(item.id)}"><a class="cart-item-image" href="product.html?id=${encodeURIComponent(item.id)}"><img src="${escape(image)}" alt="${escape(item.name)}" loading="lazy"><span class="cart-image-fallback" hidden>Z</span></a><div class="cart-item-info"><p class="cart-item-brand">${escape(item.brand || item.categoryLabel || 'ZIGVIN')}</p><h2><a href="product.html?id=${encodeURIComponent(item.id)}">${escape(item.name)}</a></h2>${variantText}<p class="cart-item-unit">${formatPrice(item.price)} each</p><div class="cart-item-links"><button type="button" data-save-item="${escape(item.id)}">Save for Later</button><button type="button" data-remove-item="${escape(item.id)}">Remove</button></div></div><div class="cart-quantity" aria-label="Quantity"><button type="button" data-qty-minus="${escape(item.id)}" aria-label="Decrease ${escape(item.name)} quantity" ${item.quantity<=1?'disabled':''}>−</button><input type="number" min="1" max="${Math.max(1,Number(item.stock)||99)}" value="${Number(item.quantity)}" data-qty-input="${escape(item.id)}" aria-label="Quantity for ${escape(item.name)}"><button type="button" data-qty-plus="${escape(item.id)}" aria-label="Increase ${escape(item.name)} quantity" ${item.quantity>=item.stock?'disabled':''}>+</button></div><div class="cart-item-total">${item.originalPrice>item.price?`<del>${formatPrice(was)}</del>`:''}<strong>${formatPrice(itemTotal)}</strong></div></article>`;
  }).join('');
  $('#promo-code').value = promoCode;
  $('#promo-feedback').innerHTML = promoCode ? `<span class="promo-applied">${escape(promoCode)} applied </span>` : '';
  const totals = getTotals();
  $('#summary-subtotal').textContent = formatPrice(totals.subtotal);
  $('#summary-discount-row').hidden = totals.discount <= 0;
  $('#summary-discount').textContent = `−${formatPrice(totals.discount)}`;
  $('#summary-promo-row').hidden = totals.promo <= 0;
  $('#summary-promo').textContent = `−${formatPrice(totals.promo)}`;
  $('#summary-shipping').textContent = totals.shipping ? formatPrice(totals.shipping) : 'Free';
  $('#summary-tax').textContent = formatPrice(totals.tax); $('#summary-total').textContent = formatPrice(totals.total);
  const savings=$('#savings-callout'); savings.hidden=totals.saved<=0; savings.textContent=totals.saved>0?`You save ${formatPrice(totals.saved)} on this order`:'';
  $('#proceed-checkout').disabled = empty; $('#proceed-checkout').title = empty ? 'Add items first' : '';
  bindItemControls();
}
function bindItemControls() {
  $('#cart-items').querySelectorAll('[data-remove-item]').forEach((button)=>button.addEventListener('click',()=>{const item=getCart().find(row=>row.id===button.dataset.removeItem);if(!item)return;removeFromCart(item.id,item.variant);showToast('Item removed','success');}));
  $('#cart-items').querySelectorAll('[data-save-item]').forEach((button)=>button.addEventListener('click',()=>{const item=getCart().find(row=>row.id===button.dataset.saveItem);if(!item)return;addToWishlist(item);removeFromCart(item.id,item.variant);showToast('Saved to your wishlist.','success');}));
  $('#cart-items').querySelectorAll('[data-qty-input]').forEach((input)=>input.addEventListener('change',()=>setItemQuantity(input.dataset.qtyInput,input.value)));
  $('#cart-items').querySelectorAll('[data-qty-minus],[data-qty-plus]').forEach((button)=>button.addEventListener('click',()=>{const id=button.dataset.qtyMinus||button.dataset.qtyPlus;const item=getCart().find(row=>row.id===id);if(item)setItemQuantity(id,Number(item.quantity)+(button.dataset.qtyPlus?1:-1));}));
  $('#cart-items').querySelectorAll('.cart-item-image img').forEach((img)=>img.addEventListener('error',()=>{img.hidden=true;img.nextElementSibling.hidden=false;},{once:true}));
}
function setItemQuantity(id, value) {
  const item=getCart().find(row=>row.id===id); if(!item)return;
  const catalogProduct=getProductById(id);const maximum=Math.max(1,Number(catalogProduct?.stock||item.stock)||99);
  updateQuantity(id,item.variant,Math.max(1,Math.min(maximum,Math.floor(Number(value)||1))));
}
function init() {
  render(); window.addEventListener('cart:updated',render); window.addEventListener('currency:changed',render);
  $('#update-cart').addEventListener('click',()=>{[...document.querySelectorAll('[data-qty-input]')].forEach((input)=>setItemQuantity(input.dataset.qtyInput,input.value));showToast('Cart updated','success');});
  $('#proceed-checkout').addEventListener('click',()=>{if(getCartCount())location.href='checkout.html';});
  $('#promo-form').addEventListener('submit',(event)=>{event.preventDefault();const code=$('#promo-code').value.trim().toUpperCase();if(promoRates[code]||code==='FREESHIP'){promoCode=code;setStorageItem('zigvin_promo_code',code);render();showToast(`${code} applied`,'success');}else{promoCode='';removeStorageItem('zigvin_promo_code');render();showToast('Invalid promo code','error');}});
}
runPageInit('cart', init);
